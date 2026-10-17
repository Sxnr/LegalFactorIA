"""API FastAPI de LegalFactorIA: clasificación ARCO+ bajo la Ley 21.719."""

import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Path, Request, status
from fastapi.middleware.cors import CORSMiddleware

import arco_service
from arco_service import APIKeyNoDisponibleError, ErrorLLM
from schemas import AnalizarRequest, ActualizarEstadoRequest, RespuestaAnalisis

load_dotenv()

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


@app.post(
    "/api/analizar-arco",
    response_model=RespuestaAnalisis,
    tags=["clasificación"],
)
async def analizar_arco(payload: AnalizarRequest) -> RespuestaAnalisis:
    """Clasifica un texto libre de un ciudadano como solicitud ARCO+."""
    try:
        analisis = await arco_service.analizar_texto(payload.texto)
    except APIKeyNoDisponibleError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc
    except ErrorLLM as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)
        ) from exc
    return arco_service.almacen.agregar(payload.texto, analisis)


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
    """Actualiza el estado de una solicitud (aprobada/rechazada/pendiente)."""
    actualizada = arco_service.almacen.actualizar_estado(
        solicitud_id, payload.estado
    )
    if actualizada is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No existe la solicitud {solicitud_id!r}.",
        )
    return actualizada
