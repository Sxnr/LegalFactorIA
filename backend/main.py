"""API FastAPI de LegalFactorIA: clasificación ARCO+ bajo la Ley 21.719."""

import logging
import os
import time
from collections import deque
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Path, Request, status
from fastapi.middleware.cors import CORSMiddleware

import arco_service
from schemas import AnalizarRequest, ActualizarEstadoRequest, RespuestaAnalisis, ahora_iso

load_dotenv()

# Los avisos propios (p. ej. "[llm] intento 1/4 falló: ...") salen con el mismo
# formato que los de uvicorn.
logging.basicConfig(level=logging.WARNING, format="%(levelname)s:  %(message)s")

_ORIGENES = [
    origen.strip()
    for origen in os.getenv("FRONTEND_ORIGIN", "http://localhost:5173").split(",")
    if origen.strip()
]
# Vite en desarrollo usa 5173; se aceptan ambos hosts equivalentes.
for _origen in ("http://localhost:5173", "http://127.0.0.1:5173"):
    if _origen not in _ORIGENES:
        _ORIGENES.append(_origen)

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

app.add_middleware(
    CORSMiddleware,
    allow_origins=_ORIGENES,
    # En desarrollo Vite puede mudarse de puerto (5173 ocupado → 5174+).
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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


@app.get("/health", tags=["salud"])
def healthcheck() -> dict[str, str]:
    """Healthcheck sin autenticación para sondeos de infraestructura."""
    return {"estado": "ok", "servicio": "legalfactoria-api", "version": "0.1.0"}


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
    ip = request.client.host if request.client else "desconocida"
    if not limitador.permitida(ip):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=(
                f"Demasiadas solicitudes desde su IP: máximo "
                f"{limitador.maximo} cada {limitador.ventana_s} segundos. "
                "Intente de nuevo en un minuto."
            ),
            headers={"Retry-After": str(limitador.ventana_s)},
        )
    # Fecha de ingreso (desde ella corre el plazo legal), antes de esperar al LLM.
    recibida_en = ahora_iso()
    try:
        analisis, pii_protegida = await arco_service.analizar_texto(payload.texto)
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
        payload.texto, analisis, pii_protegida, creado_en=recibida_en
    )


@app.get(
    "/api/solicitudes",
    response_model=list[RespuestaAnalisis],
    tags=["solicitudes"],
)
def listar_solicitudes() -> list[RespuestaAnalisis]:
    """Lista todas las solicitudes clasificadas (incluye las semillas de la demo)."""
    return arco_service.almacen.listar()


@app.patch(
    "/api/solicitudes/{solicitud_id}/estado",
    response_model=RespuestaAnalisis,
    tags=["solicitudes"],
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
