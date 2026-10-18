---
marp: true
theme: default
paginate: true
lang: es
title: LegalFactorIA — Presentación MVP (5 min)
description: Pitch 5 min · A1 Propuesta de Valor · A3 Arquitectura · A2 Prototipo · A4 Cierre
---

<style>
/* ==========================================================================
   LegalFactorIA · ESTÉTICA DE EXPEDIENTE (no es un dashboard SaaS)
   Papel: piedra muy oscura #1c1917 (stone-900) · Tinta: #e7e5e4 (stone-200)
   Acentos semánticos SOLO donde la lectura lo exige:
     · Rojo oscuro  = urgencia ALTA (Ley 21.719) + sello de oficina
     · Ámbar oscuro = urgencia MEDIA (caso de demo)
   Bordes finos, sin gradientes, sin neón, sin sombras pesadas.
   ========================================================================== */

section {
  --papel: #1c1917;
  --tarjeta: #24211f;
  --tinta: #e7e5e4;
  --tenue: #a8a29e;
  --fantasma: #78716c;
  --linea: #292524;
  --borde: #44403c;
  --urgencia: #7f1d1d;
  --urgencia-borde: #991b1b;
  --urgencia-tinta: #fecaca;
  --media: #78350f;
  --media-tinta: #fde68a;
  --mono: "Cascadia Mono", Consolas, ui-monospace, monospace;

  background: var(--papel);
  color: var(--tinta);
  font-family: "Inter", "Segoe UI", system-ui, -apple-system, sans-serif;
  font-size: 27px;
  line-height: 1.45;
  letter-spacing: -0.006em;
  padding: 52px 70px 62px;
}

/* --- Folio del expediente en cada lámina --- */
.cintillo {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 26px;
  font-family: var(--mono);
  font-size: 13.5px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--fantasma);
  border-bottom: 1px solid var(--borde);
  padding-bottom: 11px;
  margin-bottom: 32px;
}
.cintillo b { color: var(--tenue); font-weight: 600; }
.cintillo .reloj { color: var(--tenue); white-space: nowrap; }

/* --- Títulos de impacto --- */
h1 { font-size: 66px; line-height: 1.04; font-weight: 800; letter-spacing: -0.03em; margin: 0.05em 0 0.24em; }
h2 { font-size: 42px; line-height: 1.12; font-weight: 750; letter-spacing: -0.02em; margin: 0 0 0.5em; }
h3 { font-size: 15.5px; font-weight: 600; letter-spacing: 0.26em; text-transform: uppercase; color: var(--tenue); margin: 0 0 16px; }
p { margin: 0.35em 0; }
strong { color: #fafaf9; font-weight: 750; }
em { font-style: normal; color: var(--tenue); }
ul { margin: 0.5em 0; padding-left: 1.05em; }
li { margin: 0.28em 0; }
li::marker { color: var(--fantasma); }

/* --- Rutas, folios y RUTs en monoespaciada --- */
code {
  font-family: var(--mono);
  font-size: 0.8em;
  background: var(--linea);
  border: 1px solid var(--borde);
  border-radius: 3px;
  padding: 3px 9px;
  color: #fafaf9;
  white-space: nowrap;
}

/* --- A1: antes / después --- */
.antes { color: var(--fantasma); text-decoration: line-through; text-decoration-thickness: 5px; }
.ahora { color: #fafaf9; }
.kpi-sub {
  font-family: var(--mono);
  font-size: 15px;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: var(--tenue);
  margin-top: 6px;
}

/* --- Tarjetas de concepto (conceptos, no párrafos) --- */
.tarjetas { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin-top: 40px; }
.tarjeta { background: var(--tarjeta); border: 1px solid var(--borde); border-radius: 4px; padding: 16px 20px 20px; }
.tarjeta .etiqueta {
  display: block;
  font-family: var(--mono);
  font-size: 12.5px;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: var(--fantasma);
  border-bottom: 1px solid var(--linea);
  padding-bottom: 10px;
  margin-bottom: 13px;
}
.tarjeta .valor { font-size: 27px; font-weight: 750; line-height: 1.14; letter-spacing: -0.015em; color: #fafaf9; }
.tarjeta .detalle { font-size: 17px; color: var(--tenue); line-height: 1.35; margin-top: 9px; }

/* --- A3 / A2: mapas y pantallas en tabla estructurada --- */
section table { width: 100%; border-collapse: collapse; table-layout: fixed; margin: 4px 0 0; }
section table th,
section table td {
  border: 1px solid var(--borde);
  padding: 13px 15px;
  text-align: left;
  vertical-align: top;
  background: var(--tarjeta);
}
section table th {
  background: var(--linea);
  font-family: var(--mono);
  font-size: 14.5px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #fafaf9;
  font-weight: 600;
  vertical-align: middle;
}
section table th + th::before { content: "→  "; color: var(--fantasma); letter-spacing: 0; }
section table td { font-size: 20px; line-height: 1.38; }
section table td code { font-size: 15.5px; padding: 2px 7px; }
section table tr:last-child td { font-size: 18px; color: var(--tenue); }

/* --- Badges semánticos (signifiers de Norman) --- */
.badge {
  display: inline-block;
  font-family: var(--mono);
  font-size: 12.5px;
  letter-spacing: 0.14em;
  padding: 3px 9px;
  border-radius: 3px;
  vertical-align: middle;
  white-space: nowrap;
}
.badge.alta { background: var(--urgencia); border: 1px solid var(--urgencia-borde); color: var(--urgencia-tinta); }
.badge.media { background: var(--media); border: 1px solid #92400e; color: var(--media-tinta); }

/* --- Sello de oficina --- */
blockquote {
  display: inline-block;
  margin: 30px 0 0;
  padding: 13px 26px 15px;
  border: 2.5px solid var(--urgencia);
  background: rgba(127, 29, 29, 0.1);
  border-radius: 3px;
  transform: rotate(-1.1deg);
}
blockquote p {
  margin: 0;
  font-family: var(--mono);
  font-size: 21px;
  font-weight: 700;
  letter-spacing: 0.15em;
  text-transform: uppercase;
  color: var(--urgencia-tinta);
}
blockquote p + p {
  margin-top: 8px;
  font-size: 13.5px;
  font-weight: 400;
  letter-spacing: 0.18em;
  color: var(--tenue);
}

/* --- Datos sintéticos (A2) --- */
.tira {
  font-family: var(--mono);
  font-size: 13px;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--fantasma);
  border-top: 1px solid var(--borde);
  margin-top: 26px;
  padding-top: 15px;
}
.casos { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin-top: 13px; }
.caso { background: var(--tarjeta); border: 1px solid var(--linea); border-radius: 4px; padding: 11px 14px; font-size: 16.5px; line-height: 1.4; color: var(--tenue); }
.caso code { font-size: 14px; padding: 2px 7px; }
.caso .badge { margin-left: 7px; }

/* --- Cierre (A4) --- */
.final { margin-top: 32px; padding-top: 24px; border-top: 1px solid var(--borde); font-size: 34px; font-weight: 750; letter-spacing: -0.02em; }
.final span { color: var(--tenue); font-weight: 400; }

/* --- Folio monoespaciado abajo a la derecha --- */
section::after { color: var(--fantasma); font-family: var(--mono); font-size: 13.5px; letter-spacing: 0.2em; }

/* ==========================================================================
   OVERRIDES DETERMINISTAS — vencen al CSS por defecto de Marp (que pinta
   títulos azules y tablas con layout del "estilo GitHub"). Sin !important
   el expediente se ve manchado en pantalla; con él, la estética es exacta.
   ========================================================================== */
section {
  background: var(--papel) !important;
  color: var(--tinta) !important;
  font-family: "Inter", "Segoe UI", system-ui, -apple-system, sans-serif !important;
  font-size: 27px !important;
  line-height: 1.45 !important;
  padding: 52px 70px 62px !important;
}
section h1, section h2, section h3 { color: var(--tinta) !important; border-bottom: none !important; }
section h1 { font-size: 66px !important; line-height: 1.04 !important; margin: 0.05em 0 0.24em !important; font-weight: 800 !important; letter-spacing: -0.03em !important; }
section h2 { font-size: 42px !important; line-height: 1.12 !important; margin: 0 0 0.5em !important; font-weight: 750 !important; letter-spacing: -0.02em !important; }
section a { color: var(--tinta) !important; text-decoration: none !important; }
section code {
  font-family: var(--mono) !important;
  background: var(--linea) !important;
  border: 1px solid var(--borde) !important;
  color: #fafaf9 !important;
}
section table { display: table !important; overflow: visible !important; width: 100% !important; table-layout: fixed !important; border-collapse: collapse !important; }
section table th, section table td {
  border: 1px solid var(--borde) !important;
  background: var(--tarjeta) !important;
  padding: 13px 15px !important;
  text-align: left !important;
  vertical-align: top !important;
}
section table th { background: var(--linea) !important; vertical-align: middle !important; }
section table td { font-size: 20px !important; line-height: 1.38 !important; color: var(--tinta) !important; }
section table tr:last-child td { font-size: 18px !important; color: var(--tenue) !important; }
section blockquote { border: 2.5px solid var(--urgencia) !important; background: rgba(127, 29, 29, 0.1) !important; }

/* --- A2: marcadores de posición de captura (fila 1 del tbody) --- */
section.prototipo table tbody tr:first-child td {
  border-style: dashed !important;
  background: #1e1b19 !important;
  text-align: center !important;
  vertical-align: middle !important;
  height: 132px !important;
  color: var(--fantasma) !important;
  font-family: var(--mono) !important;
  font-size: 15.5px !important;
  letter-spacing: 0.18em !important;
  text-transform: uppercase !important;
}
section.prototipo table tbody tr:first-child td strong { color: var(--tenue) !important; }
</style>

<!--
GUÍA DE TIEMPO GLOBAL — máximo 5:00 · 2 oradores · cierre hablado entre 4:30 y 5:00
  0:00 → 1:30   S1 · A1 Propuesta de Valor .......... ORADOR A (Visión)
  1:30 → 2:25   S2 · A3 Arquitectura visible ........ ORADOR B (Producto)
  2:25 → 4:15   S3 · A2 Prototipo / demo en vivo .... A opera · B narra
  4:15 → 5:00   S4 · A4 Cierre y tiempos ............ B abre · A cierra
Regla de recorte: si un bloque se atrasa, se recorta el DETALLE, nunca el
nodo "Aprobación" ni el cierre. Exporta las notas con HTML habilitado:
npx @marp-team/marp-cli --html docs/presentacion_mvp.md
-->

<!-- Notas del orador:
ORADOR A (Visión) — 0:00 → 1:30 · 90 s exactos. La propuesta de valor debe
quedar dicha antes del segundo 90.
· 0:00–0:12 — Una frase de contexto: "Toda empresa mediana que recibe
  reclamos de datos personales hoy los triaja a mano."
· 0:12–0:50 — KPI: di solo los números ("veinte minutos hoy, cinco segundos
  con clasificador"). No leas la pantalla.
· 0:50–1:20 — Tres tarjetas: PROBLEMA → PARA QUIÉN → PROMESA, una idea por
  tarjeta, sin ejemplos extra.
· 1:20–1:30 — Pase de la palabra a B ("cómo lo construimos") y calla.
Control de tiempo: si el reloj pasa de 1:00 y aún no nombras a los
Encargados de Cumplimiento, salta la tarjeta PROBLEMA; el corte a 1:30 es
seco, sin frase de cierre.
-->

<div class="cintillo">
  <span><b>LEGALFACTORIA</b> · EXPEDIENTE MVP · LEY 21.719</span>
  <span class="reloj">A1 · 0:00 → 1:30 · ORADOR A</span>
</div>

# De <span class="antes">20 minutos</span><br>a <span class="ahora">5 segundos</span>

<p class="kpi-sub">Triaje de solicitudes ARCO+ por caso · con Humano en el Loop</p>

<div class="tarjetas">
  <div class="tarjeta">
    <span class="etiqueta">Problema</span>
    <div class="valor">Triaje legal lento</div>
    <div class="detalle">Ley 21.719 · plazos que corren</div>
  </div>
  <div class="tarjeta">
    <span class="etiqueta">Para quién</span>
    <div class="valor">Encargados de Cumplimiento</div>
    <div class="detalle">empresas medianas · Chile</div>
  </div>
  <div class="tarjeta">
    <span class="etiqueta">Promesa</span>
    <div class="valor">IA clasifica · humano aprueba</div>
    <div class="detalle">Humano en el Loop · 1 clic</div>
  </div>
</div>

---

<!-- Notas del orador:
ORADOR B (Producto) — 1:30 → 2:25 · 55 s. A en silencio, abriendo la demo
en paralelo.
· 1:30–1:45 — Recorre el mapa con el puntero: "escribe → clasifica → decide
  → aprueba". Una sola frase por nodo.
· 1:45–2:10 — Dos ideas: la IA solo prepara (derecho, urgencia, resumen,
  borrador) y la aprobación humana dura 1 clic.
· 2:10–2:20 — Sello: dilo, no lo leas: "la IA nunca responde al ciudadano".
· 2:20–2:25 — Paso de la palabra a A con la demo ya cargada.
Control de tiempo: si a 2:10 aún no cerraste la fila 3, elimina "cero
fricción" y las rutas; jamás recortes el nodo 4 APROBACIÓN. Límite duro 2:25.
-->

<div class="cintillo">
  <span><b>LEGALFACTORIA</b> · EXPEDIENTE MVP · LEY 21.719</span>
  <span class="reloj">A3 · 1:30 → 2:25 · ORADOR B</span>
</div>

## El ciudadano escribe. El oficial decide.

| **1 · CIUDADANO** | **2 · CLASIFICADOR IA** | **3 · OFICIAL DE CUMPLIMIENTO** | **4 · APROBACIÓN** |
|:--|:--|:--|:--|
| `/` · texto libre | derecho · urgencia · resumen · borrador | `/admin` · bandeja de entrada | 1 clic |
| cero fricción | la IA solo prepara | <span class="badge alta">ALTA</span> <span class="badge media">MEDIA</span> | Pendiente → Aprobado |

> **La IA nunca responde al ciudadano**
> clasifica · resume · redacta — firma el humano

---

<!-- _class: prototipo -->

<!-- Notas del orador:
ORADOR A opera (teclado) · ORADOR B narra — 2:25 → 4:15 · 110 s.
· 2:25–2:45 (A, 20 s) — CAPTURA 01: ruta "/", texto libre, cero campos
  obligatorios. Envia el primer caso.
· 2:45–3:15 (B, 30 s) — CAPTURA 02: caso ACCESO · ALTA (banco): badge rojo,
  resumen y borrador ya redactados. A las 3:00 ese caso debe estar completo
  en pantalla.
· 3:15–3:55 (B, 40 s) — Marca los otros dos: OPOSICIÓN · ALTA y
  PORTABILIDAD · MEDIA: misma bandeja, distinta urgencia. Aquí nombras los
  "3 datos sintéticos del JSON".
· 3:55–4:10 (A, 15 s) — CAPTURA 03: clic en "Aprobar resolución";
  Pendiente → Aprobado, botón deshabilitado (feedback de Norman).
· 4:10–4:15 (A) — "Eso es todo" y pasa al cierre.
Control de tiempo: salta al cierre con el reloj en 4:15 aunque falte el caso
PORTABILIDAD; si vas en 3:30, recorta ese caso. No pases de 4:15 o no cierras
entre 4:30 y 5:00.
-->

<div class="cintillo">
  <span><b>LEGALFACTORIA</b> · EXPEDIENTE MVP · LEY 21.719</span>
  <span class="reloj">A2 · 2:25 → 4:15 · A OPERA · B NARRA</span>
</div>

## Del texto libre al "Aprobado" en un clic

<!-- Capturas reales (1440×900) en docs/capturas/, capturadas con Playwright
     desde la app viva (frontend :5173 + backend :8000). -->

| **01 · FORMULARIO** | **02 · BANDEJA DE ENTRADA** | **03 · ACCIÓN DE APROBACIÓN** |
|:--|:--|:--|
| ![Formulario ARCO+ con texto cargado](capturas/captura-01-formulario.png) · ▶ demo en vivo | ![Bandeja con SOL-002 expandido](capturas/captura-02-bandeja.png) · ▶ demo en vivo | ![SOL-001 aprobada · 01 Aprobadas](capturas/captura-03-aprobado.png) · ▶ demo en vivo |
| `/` · texto libre · cero fricción | `/admin` · badge + resumen + borrador | Pendiente → Aprobado · 1 clic |

<p class="tira">JSON sintético · 3 casos precargados de la demo</p>

<div class="casos">
  <div class="caso"><code>ACCESO</code><span class="badge alta">ALTA</span> banco · ¿con quién comparte?</div>
  <div class="caso"><code>OPOSICIÓN</code><span class="badge alta">ALTA</span> marketing sin aviso</div>
  <div class="caso"><code>PORTABILIDAD</code><span class="badge media">MEDIA</span> cambio de operadora</div>
</div>

---

<!-- Notas del orador:
ORADOR B abre (4:15 → 4:45) · ORADOR A cierra (4:45 → 5:00).
El cierre hablado DEBE caer entre 4:30 y 5:00; último sonido a las 5:00.
· 4:15–4:25 (B) — Respiro y una línea: "clasificamos en 5 segundos y firma
  un humano".
· 4:25–4:45 (B) — HIPÓTESIS → MÉTRICA → SIGUIENTE PASO, 20 s, una frase por
  tarjeta.
· 4:45–4:55 (A) — Frase final + invitación al piloto.
· 4:55–5:00 — Silencio y corte exacto a 5:00: nunca cruzarla.
Control de tiempo: si entras antes de 4:15, deja respirar 5 s y no aceleres;
si entras pasadas 4:35, B dice solo la MÉTRICA y A cierra de inmediato; si el
reloj marca 4:50 y faltan tarjetas, omite HIPÓTESIS. Objetivo: última palabra
entre 4:45 y 5:00.
-->

<div class="cintillo">
  <span><b>LEGALFACTORIA</b> · EXPEDIENTE MVP · LEY 21.719</span>
  <span class="reloj">A4 · 4:15 → 5:00 · B ABRE · A CIERRA</span>
</div>

## Cinco segundos. Con un humano firmando.

<div class="tarjetas">
  <div class="tarjeta">
    <span class="etiqueta">Hipótesis</span>
    <div class="valor">ARCO+ a tiempo</div>
    <div class="detalle">empresas medianas · Ley 21.719</div>
  </div>
  <div class="tarjeta">
    <span class="etiqueta">Métrica norte</span>
    <div class="valor">20 min → 5 s</div>
    <div class="detalle">100% decisiones humanas</div>
  </div>
  <div class="tarjeta">
    <span class="etiqueta">Siguiente paso</span>
    <div class="valor">Piloto con Oficial</div>
    <div class="detalle">retro → iterar · Cupcake MVP</div>
  </div>
</div>

<p class="final">Gracias. <span>¿Preguntas?</span></p>
