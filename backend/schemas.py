"""Esquemas Pydantic V2 compartidos por la API y el script de demostración.

Reglas obligatorias (skill ley21719-arco):
- Clasificación ARCO+ con tipo_derecho en mayúsculas y urgencia Alta/Media/Baja.
- Siempre se incluye el campo `estado: "Pendiente de aprobación humana"`.
- Solo se procesan datos sintéticos.
"""

from datetime import datetime, timezone
from enum import Enum
from typing import Annotated

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    field_validator,
    model_validator,
)

from plazos import calcular_plazo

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
            "para el titular, citando los hechos concretos del caso (qué dato, quién "
            "lo cedió o difundió y a quién) y la exposición a multas en UTM (leves "
            "hasta 5.000 UTM, graves hasta 10.000 UTM, gravísimas hasta 20.000 UTM). "
            "Si cabe, agrega '30 días corridos' (plazo legal de respuesta, art. 11 de "
            "la Ley 19.628 modificada por la Ley 21.719); los hechos tienen prioridad."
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
            "Resolución de fondo lista para la firma del Oficial de Cumplimiento: "
            "resuelve lo pedido según el derecho (con su artículo, arts. 5 a 9) y "
            "aborda cualquier otra petición del texto; plazo de 30 días corridos "
            "(art. 11). Sin acuses de recibo genéricos ni comentarios sobre su "
            "estado: una persona la revisa y aprueba antes de enviarla."
        ),
    )


class PlazoLegal(BaseModel):
    """Plazo de respuesta calculado por `plazos.calcular_plazo` (nunca por el LLM)."""

    diasCorridos: int
    articulo: str
    articuloPlazo: str
    venceEl: str
    diasRestantes: int
    prorrogableDias: int


class TipoEventoBitacora(str, Enum):
    RECIBIDA = "recibida"
    PII_ENMASCARADA = "pii_enmascarada"
    TRIAJE_IA = "triaje_ia"
    TRIAJE_MANUAL = "triaje_manual"
    APROBADA = "aprobada"
    RECHAZADA = "rechazada"
    REABIERTA = "reabierta"


class EventoBitacora(BaseModel):
    """Un paso del expediente (trazabilidad del human-in-the-loop)."""

    evento: TipoEventoBitacora
    en: str
    detalle: str | None = None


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
    # Auditoría (CONTRATO_API.md §1): firma humana, borrador de la IA y plazo.
    resueltoEn: str | None = None
    borradorOriginalIA: str | None = None
    editadoPorOficial: bool | None = None
    plazo: PlazoLegal | None = None
    bitacora: list[EventoBitacora] = Field(default_factory=list)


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
    borrador_resolucion: str | None = Field(
        default=None,
        min_length=50,
        max_length=4000,
        description="Texto final redactado o editado por el Oficial (solo al aprobar).",
    )

    @field_validator("borrador_resolucion", mode="before")
    @classmethod
    def _sanear_borrador(cls, valor: object) -> object:
        """Quita caracteres de control (igual que con el texto del ciudadano)."""
        if not isinstance(valor, str):
            return valor
        limpio = "".join(
            caracter if caracter.isprintable() or caracter in "\n\t" else " "
            for caracter in valor
        )
        return limpio.strip()

    @model_validator(mode="after")
    def _borrador_solo_al_aprobar(self) -> "ActualizarEstadoRequest":
        if self.borrador_resolucion is not None and self.estado is not EstadoSolicitud.APROBADA:
            raise ValueError("borrador_resolucion solo se acepta al aprobar la solicitud.")
        return self


def ahora_iso() -> str:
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


def _bitacora_inicial(
    recibida_en: str, pii: list[str], triaje: EventoBitacora
) -> list[EventoBitacora]:
    """Recepción → PII enmascarada (si la hubo) → triaje (IA o manual)."""
    eventos = [EventoBitacora(evento=TipoEventoBitacora.RECIBIDA, en=recibida_en)]
    if pii:
        eventos.append(
            EventoBitacora(
                evento=TipoEventoBitacora.PII_ENMASCARADA,
                en=recibida_en,
                detalle=" · ".join(pii),
            )
        )
    eventos.append(triaje)
    return eventos


def construir_respuesta(
    id_solicitud: str,
    texto: str,
    analisis: AnalisisIA,
    pii_protegida: list[str] | None = None,
    creado_en: str | None = None,
    triado_en: str | None = None,
    detalle_triaje: str | None = None,
) -> RespuestaAnalisis:
    """Compone la respuesta legal + el bloque adaptado al frontend.

    `creado_en` es la fecha de ingreso (por defecto, ahora): desde ella corre
    el plazo legal. `triado_en` y `detalle_triaje` (p. ej. el modelo usado)
    quedan en la bitácora.
    """
    fecha = creado_en or ahora_iso()
    tipos = list(pii_protegida or [])
    tipo_frontend = _MAPEO_TIPO_FRONTEND[analisis.tipo_derecho.value]
    triaje = EventoBitacora(
        evento=TipoEventoBitacora.TRIAJE_IA,
        en=triado_en or ahora_iso(),
        detalle=detalle_triaje,
    )
    vista = VistaFrontend(
        id=id_solicitud,
        textoLibre=texto,
        tipoDerecho=tipo_frontend,
        urgencia=_MAPEO_URGENCIA_FRONTEND[analisis.urgencia.value],
        justificacionUrgencia=analisis.justificacion_urgencia,
        resumen=analisis.resumen_ia,
        estado=EstadoSolicitud.PENDIENTE.value,
        createdAt=fecha,
        borradorResolucion=analisis.borrador_resolucion,
        piiProtegida=tipos,
        borradorOriginalIA=analisis.borrador_resolucion,
        plazo=PlazoLegal(**calcular_plazo(fecha, tipo_frontend)),
        bitacora=_bitacora_inicial(fecha, tipos, triaje),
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
# El resumen también lo ve el ciudadano en su acuse: no menciona fallas técnicas.
# El motivo técnico queda solo para el Oficial (`motivoTriajeManual` y bitácora).
JUSTIFICACION_TRIAJE_MANUAL = (
    "Triaje automático no disponible: prioridad Alta por precaución hasta que el "
    "Oficial clasifique el caso; el plazo legal de 30 días corridos (art. 11) "
    "corre desde la fecha de ingreso."
)
RESUMEN_TRIAJE_MANUAL = (
    "Solicitud recibida. El equipo jurídico revisará su texto completo y la "
    "clasificará dentro del plazo legal de 30 días corridos."
)
BORRADOR_TRIAJE_MANUAL = (
    "Sin borrador automático: el triaje automático no estuvo disponible. El Oficial de "
    "Cumplimiento debe clasificar el derecho ejercido y redactar la resolución "
    "dentro del plazo legal de 30 días corridos (art. 11)."
)


def construir_respuesta_triaje_manual(
    id_solicitud: str,
    texto: str,
    motivo: str,
    pii_protegida: list[str] | None = None,
    creado_en: str | None = None,
) -> RespuestaAnalisis:
    """Solicitud registrada sin IA: pendiente, prioridad Alta y sin clasificar.

    No hay borrador de la IA (`borradorOriginalIA` = None): para aprobar, el
    Oficial debe redactar la resolución.
    """
    fecha = creado_en or ahora_iso()
    tipos = list(pii_protegida or [])
    triaje = EventoBitacora(
        evento=TipoEventoBitacora.TRIAJE_MANUAL, en=ahora_iso(), detalle=motivo
    )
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
        plazo=PlazoLegal(**calcular_plazo(fecha, None)),
        bitacora=_bitacora_inicial(fecha, tipos, triaje),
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
