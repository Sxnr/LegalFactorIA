#!/usr/bin/env python3
"""Demo de mentoria: clasificación ARCO+ en vivo con el LLM.

Uso (desde la carpeta backend/):
    python demo_mentoria.py

Envía 3 reclamos sintéticos de ciudadanos chilenos al modelo con un System
Prompt legal y muestra el resultado clasificado, validado con Pydantic.
Requiere GOOGLE_API_KEY en backend/.env (ver .env.example).
"""

import asyncio
import sys
import textwrap

import arco_service
from arco_service import APIKeyNoDisponibleError, ErrorLLM, SEMILLA_DEMO
from schemas import RespuestaAnalisis, construir_respuesta

ANSI = {
    "reset": "\033[0m",
    "negrita": "\033[1m",
    "cian": "\033[36m",
    "verde": "\033[32m",
    "amarillo": "\033[33m",
    "rojo": "\033[31m",
    "magenta": "\033[35m",
}

_COLOR_URGENCIA = {"Alta": "rojo", "Media": "amarillo", "Baja": "verde"}


def _c(texto: str, *estilos: str) -> str:
    if not sys.stdout.isatty():
        return texto
    prefijo = "".join(ANSI[e] for e in estilos)
    return f"{prefijo}{texto}{ANSI['reset']}"


def _párrafo(texto: str, sangria: str = "  ") -> str:
    envuelto = textwrap.fill(
        texto, width=88, initial_indent=sangria, subsequent_indent=sangria
    )
    return envuelto


def _titulo(n: int, texto: str) -> str:
    linea = "─" * 78
    return _c(f"\n{linea}\nCASO {n}: {texto}\n{linea}", "negrita", "cian")


def _mostrar(numero: int, texto: str, r: RespuestaAnalisis) -> None:
    color_urgencia = _COLOR_URGENCIA.get(r.urgencia.value, "reset")
    print(_titulo(numero, f"{r.id} — derecho ARCO+ ejercido"))
    print(_c("\n  Reclamo del ciudadano (datos sintéticos):", "negrita"))
    print(_párrafo(texto))
    print(_c("\n  Clasificación legal:", "negrita"))
    print(_párrafo(
        f"tipo_derecho : {_c(r.tipo_derecho.value, 'negrita', 'magenta')}"
    ))
    print(_párrafo(f"urgencia     : {_c(r.urgencia.value, 'negrita', color_urgencia)}"))
    print(_párrafo(f"por qué      : {r.justificacion_urgencia}"))
    print(_párrafo(f"estado       : {_c(r.estado, 'negrita', 'amarillo')}"))
    print(_c("\n  Resumen IA:", "negrita"))
    print(_párrafo(r.resumen_ia))
    print(_c("\n  Borrador de resolución (requiere aprobación humana):", "negrita"))
    print(_párrafo(r.borrador_resolucion))
    print(_c("\n  Adaptador frontend:", "negrita"))
    print(_párrafo(
        f"tipoDerecho={r.frontend.tipoDerecho}, "
        f"urgencia={r.frontend.urgencia}, "
        f"estado={r.frontend.estado}"
    ))
    print(_párrafo(f"justificacionUrgencia={r.frontend.justificacionUrgencia}"))
    if r.pii_protegida:
        print(_c("  Minimización PII (Ley 21.719):", "negrita"))
        print(_párrafo(
            f"PII enmascarada antes de viajar al LLM: {', '.join(r.pii_protegida)}"
        ))


# La cuota free tier de Gemini admite ~5 req/min por modelo: se espacian las
# consultas y se espera ~50 s antes de un segundo intento para los fallos.
_ESPACIO_ENTRE_CASOS = 13.0
_ESPERA_SEGUNDA_RONDA = 50.0


async def _intentar_caso(indice: int, total: int, texto: str) -> RespuestaAnalisis | None:
    print(f"  · consultando caso {indice}/{total} ...", end="", flush=True)
    try:
        analisis, pii_protegida, modelo = await arco_service.triar_texto(texto)
    except (APIKeyNoDisponibleError, ErrorLLM) as exc:
        print(" " + _c("ERROR", "rojo"))
        print(_párrafo(f"⚠ {exc}"))
        return None
    print(" " + _c(f"ok ({arco_service.detalle_modelo(modelo)})", "verde"))
    return construir_respuesta(
        f"SOL-{indice:03d}", texto, analisis, pii_protegida,
        detalle_triaje=arco_service.detalle_modelo(modelo),
    )


async def _principal() -> int:
    print(_c("LegalFactorIA — Demo de mentoria ARCO+ (Ley 21.719)", "negrita"))
    print(_c(f"Modelo: {arco_service.MODELO}", "cian"))
    try:
        arco_service._obtener_api_key()
    except APIKeyNoDisponibleError as exc:
        print(_c(f"\n✗ {exc}", "negrita", "rojo"))
        return 1
    print("Enviando 3 reclamos sintéticos al LLM con salida estructurada JSON...")

    total = len(SEMILLA_DEMO)
    resultados: dict[int, tuple[str, RespuestaAnalisis]] = {}
    pendientes = list(range(1, total + 1))

    for ronda in (1, 2):
        if not pendientes:
            break
        if ronda == 2:
            print(_c(
                f"  ⏳ esperando {_ESPERA_SEGUNDA_RONDA:.0f} s para reiniciar la "
                "cuota y reintentar los casos pendientes...",
                "amarillo",
            ))
            await asyncio.sleep(_ESPERA_SEGUNDA_RONDA)
        for i, indice in enumerate(pendientes):
            if i:
                await asyncio.sleep(_ESPACIO_ENTRE_CASOS)
            texto = SEMILLA_DEMO[indice - 1][0]
            r = await _intentar_caso(indice, total, texto)
            if r is not None:
                resultados[indice] = (texto, r)
        pendientes = [i for i in pendientes if i not in resultados]

    fallos = len(pendientes)
    for indice in sorted(resultados):
        texto, r = resultados[indice]
        _mostrar(indice, texto, r)

    print(_c("\n" + "═" * 78, "negrita"))
    print(_c(
        f"Fin de la demo · {len(resultados)} caso(s) clasificados · "
        f"{fallos} error(es)",
        "negrita",
    ))
    print(_c(
        "Toda resolución queda registrada como 'Pendiente de aprobación humana'.",
        "negrita",
        "amarillo",
    ))
    return 1 if fallos else 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(_principal()))
