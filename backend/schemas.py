"""Esquemas Pydantic V2 compartidos por la API y el script de demostración.

Reglas obligatorias (skill ley21719-arco):
- Clasificación ARCO+ con tipo_derecho en mayúsculas y urgencia Alta/Media/Baja.
- Siempre se incluye el campo `estado: "Pendiente de aprobación humana"`.
- Solo se procesan datos sintéticos.
"""

from datetime import datetime, timezone
from enum import Enum
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

ESTADO_HUMANO = "Pendiente de aprobación humana"

TextoCiudadano = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=10, max_length=4000),
]


class TipoDerecho(str, Enum):
    ACCESO = "ACCESO"
    RECTIFICACION = "RECTIFICACION"
    CANCELACION = "CANCELACION"
    OPOSICION = "OPOSICION"
    PORTABILIDAD = "PORTABILIDAD"


class Urgencia(str, Enum):
    ALTA = "Alta"
    MEDIA = "Media"
    BAJA = "Baja"


class AnalisisIA(BaseModel):
    """Salida estructurada JSON que debe devolver el LLM.

    Nota: no usar `json_schema_extra`/`examples` aquí; el SDK de Gemini
    construye su Schema nativa desde este modelo y rechaza claves extra.
    """

    tipo_derecho: TipoDerecho = Field(
        description=(
            "Derecho ARCO+ principal ejercido por el ciudadano: "
            "ACCESO, RECTIFICACION, CANCELACION, OPOSICION o PORTABILIDAD."
        )
    )
    urgencia: Urgencia = Field(
        description="Prioridad de tramitación: Alta, Media o Baja.",
    )
    justificacion_urgencia: str = Field(
        min_length=20,
        max_length=300,
        description=(
            "Explicabilidad de la prioridad: UNA sola frase (máximo 250 caracteres) "
            "que diga POR QUÉ la solicitud es Alta, Media o Baja según el riesgo "
            "para el titular. Debe incluir literalmente '30 días corridos' (plazo "
            "legal de respuesta, art. 11 de la Ley 19.628 modificada por la Ley "
            "21.719) y la exposición a multas en UTM (leves hasta 5.000 UTM, graves "
            "hasta 10.000 UTM, gravísimas hasta 20.000 UTM)."
        ),
    )
    resumen_ia: str = Field(
        min_length=20,
        max_length=600,
        description="Resumen objetivo y neutro de la solicitud del ciudadano.",
    )
    borrador_resolucion: str = Field(
        min_length=50,
        max_length=4000,
        description=(
            "Borrador de resolución motivada para revisión y aprobación "
            "por una persona (human-in-the-loop). No es una resolución final."
        ),
    )


class VistaFrontend(BaseModel):
    """Adaptador al contrato de datos del frontend React (src/lib/types.ts).

    Equivale exactamente a la interfaz `Solicitud` del frontend.
    """

    id: str
    textoLibre: str
    tipoDerecho: str | None  # null solo con triajeManual (el LLM no respondió)
    urgencia: str
    justificacionUrgencia: str
    resumen: str
    estado: str
    createdAt: str
    borradorResolucion: str
    piiProtegida: list[str] = Field(
        default_factory=list,
        description="Tipos de PII enmascarados antes de enviar el texto al LLM.",
    )
    triajeManual: bool = False
    motivoTriajeManual: str | None = None


class RespuestaAnalisis(BaseModel):
    """Respuesta completa del endpoint: esquema legal + adaptador frontend."""

    id: str
    texto_ciudadano: TextoCiudadano
    tipo_derecho: TipoDerecho | None  # None solo con triaje_manual
    urgencia: Urgencia
    justificacion_urgencia: str
    resumen_ia: str
    borrador_resolucion: str
    estado: str = ESTADO_HUMANO
    pii_protegida: list[str] = Field(
        default_factory=list,
        description=(
            "Tipos de PII que NO viajaron al LLM (minimización, Ley 21.719): "
            "alguno de RUT, EMAIL, FONO."
        ),
    )
    triaje_manual: bool = Field(
        default=False,
        description=(
            "True si el LLM no respondió: la solicitud entró igual, pendiente, "
            "para que el Oficial haga el triaje."
        ),
    )
    motivo_triaje_manual: str | None = Field(
        default=None,
        description="Tipo de error y código HTTP de la falla del LLM (sin datos sensibles).",
    )
    frontend: VistaFrontend
    createdAt: str


class AnalizarRequest(BaseModel):
    """Cuerpo del POST /api/analizar-arco.

    Límites duros de entrada: 10 a 4000 caracteres (via `TextoCiudadano`),
    aplicados por Pydantic antes de tocar el LLM.
    """

    model_config = ConfigDict(str_strip_whitespace=True)

    texto: TextoCiudadano = Field(
        description="Texto libre escrito por el ciudadano (datos sintéticos).",
    )


class EstadoSolicitud(str, Enum):
    """Estado de flujo de trabajo (human-in-the-loop) del frontend."""

    PENDIENTE = "pendiente"
    APROBADA = "aprobada"
    RECHAZADA = "rechazada"


# Texto legal asociado a cada estado de flujo. El literal por defecto es el
# exigido por el skill ley21719-arco; tras la revisión humana se actualiza.
ESTADO_LEGAL = {
    EstadoSolicitud.PENDIENTE: ESTADO_HUMANO,
    EstadoSolicitud.APROBADA: "Aprobada por revisión humana",
    EstadoSolicitud.RECHAZADA: "Rechazada por revisión humana",
}


class ActualizarEstadoRequest(BaseModel):
    """Cuerpo del PATCH /api/solicitudes/{id}/estado."""

    estado: EstadoSolicitud


def _iso_now() -> str:
    return (
        datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")
    )


_MAPEO_TIPO_FRONTEND = {
    TipoDerecho.ACCESO.value: "acceso",
    TipoDerecho.RECTIFICACION.value: "rectificacion",
    TipoDerecho.CANCELACION.value: "cancelacion",
    TipoDerecho.OPOSICION.value: "oposicion",
    TipoDerecho.PORTABILIDAD.value: "portabilidad",
}

_MAPEO_URGENCIA_FRONTEND = {
    Urgencia.ALTA.value: "alta",
    Urgencia.MEDIA.value: "media",
    Urgencia.BAJA.value: "baja",
}


def construir_respuesta(
    id_solicitud: str,
    texto: str,
    analisis: AnalisisIA,
    pii_protegida: list[str] | None = None,
) -> RespuestaAnalisis:
    """Compone la respuesta legal + el bloque adaptado al frontend."""
    fecha = _iso_now()
    tipos = list(pii_protegida or [])
    vista = VistaFrontend(
        id=id_solicitud,
        textoLibre=texto,
        tipoDerecho=_MAPEO_TIPO_FRONTEND[analisis.tipo_derecho.value],
        urgencia=_MAPEO_URGENCIA_FRONTEND[analisis.urgencia.value],
        justificacionUrgencia=analisis.justificacion_urgencia,
        resumen=analisis.resumen_ia,
        estado=EstadoSolicitud.PENDIENTE.value,
        createdAt=fecha,
        borradorResolucion=analisis.borrador_resolucion,
        piiProtegida=tipos,
    )
    return RespuestaAnalisis(
        id=id_solicitud,
        texto_ciudadano=texto,
        tipo_derecho=analisis.tipo_derecho,
        urgencia=analisis.urgencia,
        justificacion_urgencia=analisis.justificacion_urgencia,
        resumen_ia=analisis.resumen_ia,
        borrador_resolucion=analisis.borrador_resolucion,
        estado=ESTADO_HUMANO,
        pii_protegida=tipos,
        frontend=vista,
        createdAt=fecha,
    )


# Textos fijos de una solicitud que entra sin triaje IA (el LLM no respondió).
JUSTIFICACION_TRIAJE_MANUAL = (
    "Triaje automático no disponible: prioridad Alta por precaución hasta que el "
    "Oficial clasifique el caso; el plazo legal de 30 días corridos (art. 11) "
    "corre desde la fecha de ingreso."
)
RESUMEN_TRIAJE_MANUAL = (
    "Sin resumen automático: el modelo de IA no respondió. Revisar el reclamo "
    "original del ciudadano."
)
BORRADOR_TRIAJE_MANUAL = (
    "Sin borrador automático: el modelo de IA no respondió. El Oficial de "
    "Cumplimiento debe clasificar el derecho ejercido y redactar la resolución "
    "dentro del plazo legal de 30 días corridos (art. 11)."
)


def construir_respuesta_triaje_manual(
    id_solicitud: str,
    texto: str,
    motivo: str,
    pii_protegida: list[str] | None = None,
) -> RespuestaAnalisis:
    """Solicitud registrada sin IA: pendiente, prioridad Alta y sin clasificar."""
    fecha = _iso_now()
    tipos = list(pii_protegida or [])
    vista = VistaFrontend(
        id=id_solicitud,
        textoLibre=texto,
        tipoDerecho=None,
        urgencia=_MAPEO_URGENCIA_FRONTEND[Urgencia.ALTA.value],
        justificacionUrgencia=JUSTIFICACION_TRIAJE_MANUAL,
        resumen=RESUMEN_TRIAJE_MANUAL,
        estado=EstadoSolicitud.PENDIENTE.value,
        createdAt=fecha,
        borradorResolucion=BORRADOR_TRIAJE_MANUAL,
        piiProtegida=tipos,
        triajeManual=True,
        motivoTriajeManual=motivo,
    )
    return RespuestaAnalisis(
        id=id_solicitud,
        texto_ciudadano=texto,
        tipo_derecho=None,
        urgencia=Urgencia.ALTA,
        justificacion_urgencia=JUSTIFICACION_TRIAJE_MANUAL,
        resumen_ia=RESUMEN_TRIAJE_MANUAL,
        borrador_resolucion=BORRADOR_TRIAJE_MANUAL,
        estado=ESTADO_HUMANO,
        pii_protegida=tipos,
        triaje_manual=True,
        motivo_triaje_manual=motivo,
        frontend=vista,
        createdAt=fecha,
    )
