"""API FastAPI de LegalFactorIA: clasificación ARCO+ bajo la Ley 21.719."""

import logging
import os
import secrets
import time
from collections import deque
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException, Path, Request, status
from fastapi.middleware.cors import CORSMiddleware

import arco_service
from schemas import AnalizarRequest, ActualizarEstadoRequest, RespuestaAnalisis, ahora_iso

load_dotenv()

# Los avisos propios (p. ej. "[llm] intento 1/2 falló: ...") salen con el mismo
# formato que los de uvicorn.
logging.basicConfig(level=logging.WARNING, format="%(levelname)s:  %(message)s")
logger = logging.getLogger("legalfactoria.api")


def configuracion_cors(entorno: str, frontend_origin: str) -> dict:
    """CORS por lista blanca (FRONTEND_ORIGIN, separados por coma).

    En producción solo se aceptan esos orígenes; en desarrollo se suman los de
    Vite en localhost. Se leen al arrancar: cambiarlos exige reiniciar.
    """
    en_produccion = entorno.strip().lower() == "produccion"
    origenes = [origen.strip() for origen in frontend_origin.split(",") if origen.strip()]
    if not en_produccion:
        # Vite en desarrollo usa 5173; se aceptan ambos hosts equivalentes.
        for origen in ("http://localhost:5173", "http://127.0.0.1:5173"):
            if origen not in origenes:
                origenes.append(origen)
    return {
        "allow_origins": origenes,
        # Solo en desarrollo: Vite puede mudarse de puerto (5173 ocupado → 5174+).
        "allow_origin_regex": None if en_produccion else r"http://(localhost|127\.0\.0\.1)(:\d+)?",
        "allow_credentials": False,  # el token del Oficial viaja en un header, no en cookies
        "allow_methods": ["GET", "POST", "PATCH"],
        "allow_headers": ["Content-Type", "X-Admin-Token"],
    }


_CORS = configuracion_cors(
    os.getenv("ENTORNO", "desarrollo"), os.getenv("FRONTEND_ORIGIN", "")
)
if not _CORS["allow_origins"]:
    logger.warning("[api] FRONTEND_ORIGIN vacío en producción: el navegador no podrá llamar a la API")


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    arco_service.sembrar_almacen()
    yield


app = FastAPI(
    title="LegalFactorIA API",
    description=(
        "Clasificador de solicitudes ARCO+ de ciudadanos chilenos bajo la "
        "Ley 21.719. Human-in-the-loop garantizado: toda resolución es un "
        "borrador pendiente de aprobación humana."
    ),
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(CORSMiddleware, **_CORS)

# Cabeceras de seguridad básicas para toda respuesta de la API.
_CABECERAS_SEGURIDAD = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
}


@app.middleware("http")
async def cabeceras_seguridad(request: Request, call_next):
    """Higiene de cabeceras: sin MIME sniffing, sin framing, sin rastreo."""
    respuesta = await call_next(request)
    for clave, valor in _CABECERAS_SEGURIDAD.items():
        respuesta.headers.setdefault(clave, valor)
    if request.url.path.startswith("/api/"):
        # Endpoints JSON: nada debe embeber ni ejecutar estas respuestas.
        # (Solo /api/* para no romper Swagger UI en /docs.)
        respuesta.headers["Content-Security-Policy"] = (
            "default-src 'none'; frame-ancestors 'none'"
        )
    return respuesta


# ── Límite de tasa por IP (OWASP LLM04: denegación de servicio al modelo) ──
# Ventana deslizante en memoria: protege la cuota del LLM y evita abuso del
# portal público sin necesidad de dependencias externas (MVP en memoria).

_MAX_PETICIONES = 10
_VENTANA_SEGUNDOS = 60


class RateLimiter:
    """Controla cuántas peticiones hace cada IP en una ventana deslizante."""

    def __init__(self, maximo: int = _MAX_PETICIONES, ventana_s: int = _VENTANA_SEGUNDOS):
        self.maximo = maximo
        self.ventana_s = ventana_s
        self._historial: dict[str, deque[float]] = {}

    def _ventana(self, ip: str) -> deque[float]:
        return self._historial.setdefault(ip, deque())

    def permitida(self, ip: str, ahora: float | None = None) -> bool:
        """True si la IP aún está bajo el cupo; registra el intento si lo está."""
        instante = time.monotonic() if ahora is None else ahora
        ventana = self._ventana(ip)
        while ventana and instante - ventana[0] >= self.ventana_s:
            ventana.popleft()
        if len(ventana) >= self.maximo:
            return False
        ventana.append(instante)
        return True

    def limpiar(self) -> None:
        """Vacía todo el estado (usado por la suite de tests)."""
        self._historial.clear()


limitador = RateLimiter()
# Cupo propio del reset de la demo: no comparte ventana con el formulario ciudadano.
limitador_reset = RateLimiter(maximo=3, ventana_s=60)


def _exigir_cupo(limitador_ip: RateLimiter, request: Request) -> None:
    """429 con Retry-After si la IP agotó su cupo en ese limitador."""
    ip = request.client.host if request.client else "desconocida"
    if not limitador_ip.permitida(ip):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=(
                f"Demasiadas solicitudes desde su IP: máximo "
                f"{limitador_ip.maximo} cada {limitador_ip.ventana_s} segundos. "
                "Intente de nuevo en un minuto."
            ),
            headers={"Retry-After": str(limitador_ip.ventana_s)},
        )


# ── Acceso del Oficial de Cumplimiento (human-in-the-loop) ──
# Token compartido en el header X-Admin-Token. ADMIN_TOKEN y DEMO_MODE se leen en
# cada request (no al importar): se pueden rotar sin tocar código y los tests los
# cambian con patch.dict(os.environ).


def requerir_oficial(
    x_admin_token: Annotated[str | None, Header(description="Token del Oficial")] = None,
) -> None:
    """503 si el servidor no tiene ADMIN_TOKEN (fail-closed); 401 si no coincide."""
    esperado = os.getenv("ADMIN_TOKEN", "").strip()
    if not esperado:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Acceso del Oficial no configurado en el servidor.",
        )
    recibido = (x_admin_token or "").strip()
    # Comparación en bytes y en tiempo constante (un str no ASCII haría fallar a compare_digest).
    if not recibido or not secrets.compare_digest(recibido.encode(), esperado.encode()):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token del Oficial ausente o inválido.",
        )


def requerir_demo() -> None:
    """Fuera de DEMO_MODE=true el reset no existe (404, como cualquier ruta inexistente)."""
    if os.getenv("DEMO_MODE", "false").strip().lower() != "true":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not Found")


def _estado_servicio() -> dict[str, str | None]:
    """Salud del servicio y versión desplegada (contrato §4 bis).

    Render define RENDER_GIT_COMMIT y RENDER_GIT_BRANCH en cada despliegue: así
    se verifica qué commit corre en producción sin gastar cuota del LLM. En
    local no existen y se informan como null.
    """
    commit = os.getenv("RENDER_GIT_COMMIT", "").strip()
    rama = os.getenv("RENDER_GIT_BRANCH", "").strip()
    return {
        "estado": "ok",
        "servicio": "legalfactoria-api",
        "version": "0.1.0",
        "commit": commit[:7] or None,
        "rama": rama or None,
    }


@app.get("/health", tags=["salud"])
def healthcheck() -> dict[str, str | None]:
    """Healthcheck sin autenticación para sondeos de infraestructura."""
    return _estado_servicio()


@app.get("/api/estado", tags=["salud"])
def estado() -> dict[str, str | None]:
    """Lo mismo que /health en una ruta neutra para el frontend: algunos
    bloqueadores de anuncios (Brave) bloquean las URL que terminan en /health."""
    return _estado_servicio()


@app.post(
    "/api/analizar-arco",
    response_model=RespuestaAnalisis,
    tags=["clasificación"],
)
async def analizar_arco(
    payload: AnalizarRequest, request: Request
) -> RespuestaAnalisis:
    """Clasifica un texto libre de un ciudadano como solicitud ARCO+.

    Si el LLM falla (caída, cuota, API key ausente, salida inválida), la
    solicitud entra igual: pendiente y con triaje manual. Nunca 5xx.
    """
    _exigir_cupo(limitador, request)
    # Fecha de ingreso (desde ella corre el plazo legal), antes de esperar al LLM.
    recibida_en = ahora_iso()
    try:
        resultado = await arco_service.triar_texto(payload.texto)
    except Exception as exc:  # noqa: BLE001 - ninguna falla del LLM deja fuera la solicitud
        motivo = arco_service.describir_error(exc)
        registrada = arco_service.almacen.agregar_triaje_manual(
            payload.texto, motivo, creado_en=recibida_en
        )
        arco_service.logger.warning(
            "[llm] %s registrada con triaje manual: %s", registrada.id, motivo
        )
        return registrada
    return arco_service.almacen.agregar(
        payload.texto,
        resultado.analisis,
        resultado.pii_protegida,
        creado_en=recibida_en,
        detalle_triaje=arco_service.detalle_modelo(resultado.modelo),
    )


@app.get(
    "/api/solicitudes",
    response_model=list[RespuestaAnalisis],
    tags=["solicitudes"],
    dependencies=[Depends(requerir_oficial)],
)
def listar_solicitudes() -> list[RespuestaAnalisis]:
    """Bandeja del Oficial: todas las solicitudes (incluye las semillas de la demo)."""
    return arco_service.almacen.listar()


@app.post(
    "/api/demo/reset",
    tags=["demo"],
    # Orden: 404 fuera de DEMO_MODE → 401/503 sin token → 429 por cupo propio.
    dependencies=[Depends(requerir_demo), Depends(requerir_oficial)],
)
def reiniciar_demo(request: Request) -> dict[str, bool | int]:
    """Vuelve la bandeja a las 3 semillas pendientes y reinicia los folios."""
    _exigir_cupo(limitador_reset, request)
    arco_service.almacen.reiniciar()
    arco_service.sembrar_almacen()
    return {"ok": True, "solicitudes": len(arco_service.almacen.listar())}


@app.patch(
    "/api/solicitudes/{solicitud_id}/estado",
    response_model=RespuestaAnalisis,
    tags=["solicitudes"],
    dependencies=[Depends(requerir_oficial)],
)
def actualizar_estado_solicitud(
    solicitud_id: Annotated[str, Path(description="Id de la solicitud, ej. SOL-001")],
    payload: ActualizarEstadoRequest,
) -> RespuestaAnalisis:
    """Decisión del Oficial: aprobar (con borrador editado opcional), rechazar o reabrir.

    409 si la solicitud ya estaba resuelta; 422 si es un triaje manual y se
    intenta aprobar sin redactar la resolución.
    """
    try:
        actualizada = arco_service.almacen.actualizar_estado(
            solicitud_id, payload.estado, payload.borrador_resolucion
        )
    except arco_service.TransicionInvalida as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    except arco_service.BorradorRequerido as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)
        ) from exc
    if actualizada is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No existe la solicitud {solicitud_id!r}.",
        )
    return actualizada
