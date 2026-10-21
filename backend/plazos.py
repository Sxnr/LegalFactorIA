"""Plazo legal de respuesta (art. 11, Ley 19.628 modificada por la Ley 21.719).

El plazo lo calcula el código, nunca el LLM (OWASP LLM09): el Oficial decide
con fechas deterministas. Todo se cuenta en el calendario de Chile: una
solicitud recibida a las 23:30 en Santiago ya es "mañana" en UTC, y contar
en UTC correría el vencimiento un día.
"""

from datetime import datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

ZONA_CHILE = ZoneInfo("America/Santiago")
DIAS_CORRIDOS = 30  # desde la fecha de ingreso de la solicitud
PRORROGA_DIAS_CORRIDOS = 30  # una sola vez
_LEY = "Ley 19.628 (mod. Ley 21.719)"
ARTICULO_PLAZO = f"Art. 11 {_LEY}"

# Artículo del derecho ejercido, por tipo de derecho del contrato frontend.
ARTICULOS = {
    "acceso": "Art. 5",
    "rectificacion": "Art. 6",
    "cancelacion": "Art. 7",
    "oposicion": "Art. 8",
    "portabilidad": "Art. 9",
}


def _a_datetime(iso: str) -> datetime:
    fecha = datetime.fromisoformat(iso.replace("Z", "+00:00"))
    return fecha if fecha.tzinfo else fecha.replace(tzinfo=timezone.utc)


def articulo_para(tipo_derecho: str | None) -> str:
    """Artículo del derecho; sin clasificar (triaje manual) → el del plazo."""
    articulo = ARTICULOS.get(tipo_derecho or "")
    return f"{articulo} {_LEY}" if articulo else ARTICULO_PLAZO


def calcular_plazo(
    creado_en: str, tipo_derecho: str | None, ahora: datetime | None = None
) -> dict:
    """Plazo en el formato de `VistaFrontend.plazo` (ver CONTRATO_API.md §1).

    Último día = fecha de ingreso en Chile + 30 días corridos; vence a las
    23:59:59 de ese día, hora de Chile. `diasRestantes` es negativo si venció.
    """
    ingreso = _a_datetime(creado_en).astimezone(ZONA_CHILE).date()
    ultimo_dia = ingreso + timedelta(days=DIAS_CORRIDOS)
    hoy = (ahora or datetime.now(timezone.utc)).astimezone(ZONA_CHILE).date()
    vence_el = datetime.combine(ultimo_dia, time(23, 59, 59), tzinfo=ZONA_CHILE)
    return {
        "diasCorridos": DIAS_CORRIDOS,
        "articulo": articulo_para(tipo_derecho),
        "articuloPlazo": ARTICULO_PLAZO,
        "venceEl": vence_el.isoformat(),
        "diasRestantes": (ultimo_dia - hoy).days,
        "prorrogableDias": PRORROGA_DIAS_CORRIDOS,
    }


def hace_dias(dias: int, ahora: datetime | None = None) -> str:
    """ISO UTC de "hace N días" contados en el calendario de Chile.

    Se resta en hora local para que el cambio de horario no corra la fecha
    (usado por las semillas de la demo).
    """
    local = (ahora or datetime.now(timezone.utc)).astimezone(ZONA_CHILE)
    pasado = (local - timedelta(days=dias)).astimezone(timezone.utc)
    return pasado.isoformat(timespec="seconds").replace("+00:00", "Z")
