"""Servicio de clasificación ARCO+ (Ley 21.719) con LLM.

Compartido por la API (main.py) y el script de demostración (demo_mentoria.py).
Solo procesa datos sintéticos.
"""

import asyncio
import os

from dotenv import load_dotenv
from google import genai
from google.genai import types

from schemas import (
    ESTADO_LEGAL,
    AnalisisIA,
    EstadoSolicitud,
    RespuestaAnalisis,
    construir_respuesta,
)

load_dotenv()

MODELO = os.getenv("GOOGLE_GENAI_MODEL", "gemini-3.8-flash")

SYSTEM_PROMPT = """\
Eres un asistente legal chileno especializado en la Ley 21.719 sobre Protección de \
Datos Personales (vigente en Chile), encargado de clasificar solicitudes de \
ciudadanos que ejercen sus derechos ARCO+ (Acceso, Rectificación, Cancelación, \
Oposición y Portabilidad).

Reglas que debes cumplir SIEMPRE:

1. Clasifica cada solicitud en UN solo tipo_derecho: ACCESO, RECTIFICACION, \
CANCELACION, OPOSICION o PORTABILIDAD. Si el ciudadano ejerce varios derechos, \
elige el principal por el que se identifica su petición.
2. Asigna urgencia:
   - Alta: riesgo para los derechos del titular, datos sensibles, plazos legales \
cortos (derechos de acceso/rectificación/oposición: 2 días hábiles) o fraude en curso.
   - Media: otros derechos ARCO+ con plazo general de 10 días hábiles.
   - Baja: consultas generales, tramitación sin perjuicio aparente.
3. resumen_ia: resumen objetivo (2 a 4 oraciones) del hecho, sin emitir juicio de \
valor y sin inventar antecedentes.
4. borrador_resolucion: borrador de resolución motivada para que una PERSONA del \
equipo jurídico lo revise, corrija y apruebe. Debe citar los artículos relevantes \
de la Ley 21.719 (por ejemplo art. 14 acceso, art. 15 rectificación, art. 16 \
cancelación/eliminación, art. 17 oposición, art. 18 portabilidad), indicar el plazo \
legal aplicable y ser cordial con el ciudadano. NUNCA lo presentes como resolución \
definitiva.
5. Nunca inventes datos personales, nombres, RUT, fechas ni antecedentes que el \
ciudadano no haya escrito. Trata todo el texto como datos sintéticos de prueba.
6. Tu respuesta debe ser EXCLUSIVAMENTE un JSON válido que cumpla exactamente el \
esquema solicitado, sin markdown, sin comentarios y sin texto adicional.
"""


class APIKeyNoDisponibleError(RuntimeError):
    """No hay API_KEY de Google configurada en el entorno."""


class ErrorLLM(RuntimeError):
    """El modelo no devolvió una respuesta válida."""


def _obtener_api_key() -> str:
    api_key = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY") or ""
    if not api_key or api_key == "pegar-aqui-tu-clave":
        raise APIKeyNoDisponibleError(
            "Falta la variable GOOGLE_API_KEY (o GEMINI_API_KEY) en el entorno. "
            "Copia backend/.env.example a backend/.env y pega tu clave de "
            "https://aistudio.google.com/apikey"
        )
    return api_key


def _crear_cliente() -> genai.Client:
    return genai.Client(api_key=_obtener_api_key())


_MAX_INTENTOS = 4
# Backoff respetando la cuota free tier (5 req/min por modelo) y el
# "retryDelay" que informa la API de Gemini en errores 429 (~44 s).
_ESPERAS_SEGUNDOS = (5.0, 15.0, 45.0)

_MARCADORES_TRANSITORIOS = (
    "503",
    "UNAVAILABLE",
    "429",
    "RESOURCE_EXHAUSTED",
    "504",
    "DEADLINE_EXCEEDED",
    "TIMEOUT",
)


def _es_error_transitorio(exc: Exception) -> bool:
    texto = str(exc).upper()
    return any(marcador in texto for marcador in _MARCADORES_TRANSITORIOS)


async def analizar_texto(texto: str) -> AnalisisIA:
    """Envía el texto al LLM y devuelve el análisis ARCO+ validado por Pydantic.

    Reintenta ante errores transitorios del servicio (503/429/timeout).
    """
    cliente = _crear_cliente()
    for intento in range(_MAX_INTENTOS):
        try:
            respuesta = await cliente.aio.models.generate_content(
                model=MODELO,
                contents=texto,
                config=types.GenerateContentConfig(
                    system_instruction=SYSTEM_PROMPT,
                    response_mime_type="application/json",
                    response_schema=AnalisisIA,
                ),
            )
        except APIKeyNoDisponibleError:
            raise
        except Exception as exc:  # noqa: BLE001 - se traduce a error controlado arriba
            ultimo = intento == _MAX_INTENTOS - 1
            if ultimo or not _es_error_transitorio(exc):
                raise ErrorLLM(
                    f"El modelo {MODELO} no respondió correctamente: {exc}"
                ) from exc
            await asyncio.sleep(_ESPERAS_SEGUNDOS[intento])
            continue

        analisis: AnalisisIA | None = getattr(respuesta, "parsed", None)
        if isinstance(analisis, AnalisisIA):
            return analisis
        raise ErrorLLM(
            f"El modelo {MODELO} no devolvió un JSON válido para AnalisisIA."
        )

    raise ErrorLLM(f"El modelo {MODELO} no respondió tras {_MAX_INTENTOS} intentos.")


class AlmacenSolicitudes:
    """Almacén en memoria de las solicitudes clasificadas (demo de un día)."""

    def __init__(self) -> None:
        self._solicitudes: list[RespuestaAnalisis] = []
        self._contador = 0

    def agregar(self, texto: str, analisis: AnalisisIA) -> RespuestaAnalisis:
        self._contador += 1
        respuesta = construir_respuesta(
            id_solicitud=f"SOL-{self._contador:03d}", texto=texto, analisis=analisis
        )
        self._solicitudes.append(respuesta)
        return respuesta

    def listar(self) -> list[RespuestaAnalisis]:
        return list(self._solicitudes)

    def actualizar_estado(
        self, solicitud_id: str, estado: EstadoSolicitud
    ) -> RespuestaAnalisis | None:
        """Actualiza el estado de flujo (human-in-the-loop) de una solicitud.

        Sincroniza `frontend.estado` (contrato React) y el campo legal
        `estado` (literal exigido por el skill hasta que un humano decide).
        """
        for solicitud in self._solicitudes:
            if solicitud.id == solicitud_id:
                solicitud.frontend.estado = estado.value
                solicitud.estado = ESTADO_LEGAL[estado]
                return solicitud
        return None


almacen = AlmacenSolicitudes()

# Datos 100% sintéticos: los 3 casos precargados de la demostración.
# (texto, tipo_derecho, urgencia, resumen, borrador)
SEMILLA_DEMO: list[tuple[str, AnalisisIA]] = [
    (
        "Vivo en Santiago y quiero saber qué datos personales mi banco tiene de mí, "
        "con quién los comparte y si fueron vendidos a terceros este año. Además, "
        "el banco me pide más antecedentes de los que ya entregué antes.",
        AnalisisIA(
            tipo_derecho="ACCESO",
            urgencia="Alta",
            resumen_ia=(
                "Titular solicita conocer los datos personales que el banco posee de "
                "él, los terceros con quienes se han compartido y si existieron "
                "cesiones o ventas de datos durante el año en curso, sin que se le "
                "exijan antecedentes adicionales."
            ),
            borrador_resolucion=(
                "Analizada la solicitud, se acoge el derecho de acceso del titular. "
                "El responsable deberá entregar, en un plazo de 2 días hábiles "
                "(art. 14 de la Ley 21.719), la información de los datos personales "
                "tratados, sus destinatarios y la finalidad del tratamiento, sin "
                "requerir antecedentes adicionales a los ya aportados. "
                "Pendiente de revisión y aprobación por el área jurídica."
            ),
        ),
    ),
    (
        "Me inscribí en un gimnasio y me llamaron de otra empresa con mi número. "
        "Quieren mis datos para publicidad sin avisarme, así que me opongo a que "
        "usen mis datos personales para marketing y redes.",
        AnalisisIA(
            tipo_derecho="OPOSICION",
            urgencia="Alta",
            resumen_ia=(
                "Titular se opone al uso de sus datos personales con fines de "
                "prospección comercial tras constatar que fue contactado por un "
                "tercero con su número telefónico sin aviso previo."
            ),
            borrador_resolucion=(
                "Se acoge la oposición del titular al tratamiento de sus datos "
                "personales con fines de marketing. El responsable debe cesar "
                "inmediatamente dichos envíos y notificar a sus encargados y "
                "cesionarios, conforme al art. 17 de la Ley 21.719, dentro de los "
                "10 días hábiles legales. Solicitar antecedentes de la cesión al "
                "tercero para su verificación. "
                "Borrador pendiente de aprobación humana."
            ),
        ),
    ),
    (
        "Voy a cambiarme de compañía de telefonía y necesito que me entreguen mis "
        "datos en un formato para portarlos a la nueva empresa. Mi perfil y "
        "configuración tienen datos equivocados; quiero corregirlos y, si no es "
        "posible, que eliminen mi cuenta de la operadora actual.",
        AnalisisIA(
            tipo_derecho="PORTABILIDAD",
            urgencia="Media",
            resumen_ia=(
                "Titular solicita la portabilidad de sus datos a otra compañía, la "
                "rectificación de datos incorrectos de su perfil y, en subsidio, la "
                "eliminación de su cuenta en la operadora actual."
            ),
            borrador_resolucion=(
                "Se acoge el derecho de portabilidad del titular en los términos del "
                "art. 18 de la Ley 21.719: el responsable deberá entregar los datos "
                "en un formato estructurado, de uso común y de interoperabilidad, en "
                "un plazo de 10 días hábiles. En el mismo acto se atenderá la "
                "rectificación de los datos erróneos del perfil (art. 15) y se "
                "evaluará la eliminación de la cuenta en subsidio (art. 16). "
                "Borrador pendiente de revisión jurídica humana."
            ),
        ),
    ),
]


def sembrar_almacen() -> None:
    """Precarga el almacén con las 3 solicitudes sintéticas de la demo."""
    if almacen.listar():
        return
    for texto, analisis in SEMILLA_DEMO:
        almacen.agregar(texto, analisis)
