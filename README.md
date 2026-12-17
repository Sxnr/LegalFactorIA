<p align="center">
  <img src="docs/marca/logo-sin-fondo.png" alt="Logo de LegalFactorIA: una L gótica con un reloj de arena" width="110">
</p>

<h1 align="center">LegalFactorIA</h1>

<p align="center">
  <b>Triaje con IA de solicitudes de datos personales bajo la Ley 21.719 de Chile, con firma humana obligatoria.</b>
</p>

<p align="center">
  <a href="https://legal-factor-ia.vercel.app">Demo en vivo</a> ·
  <a href="https://www.youtube.com/watch?v=W9Up8VCWg7o">Video (2:29)</a> ·
  <a href="docs/productia/presentacion_mvp.pdf">Deck</a> ·
  <a href="docs/ARQUITECTURA.md">Arquitectura</a>
</p>

<p align="center">
  <a href="https://github.com/Sxnr/LegalFactorIA/actions/workflows/ci.yml"><img src="https://github.com/Sxnr/LegalFactorIA/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="Licencia MIT"></a>
  <img src="https://img.shields.io/badge/Python-3.14-3776AB?logo=python&logoColor=white" alt="Python 3.14">
  <img src="https://img.shields.io/badge/FastAPI-0.143-009688?logo=fastapi&logoColor=white" alt="FastAPI">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19">
  <img src="https://img.shields.io/badge/LLM-Gemini-4285F4?logo=google&logoColor=white" alt="Gemini">
</p>

<p align="center"><sub>Proyecto terminado (desafío ProductIA, octubre de 2026). La demo sigue publicada en planes gratuitos y puede tardar en despertar o estar apagada; el video muestra el recorrido completo.</sub></p>

---

> **In short (English):** LegalFactorIA is a full-stack MVP that helps Chilean companies answer personal-data
> requests under the new data protection law (Ley 21.719). A citizen writes in plain language; the backend
> masks personal identifiers, asks Gemini to classify the right being exercised, explain the urgency and draft
> a legal response, and computes the 30-day legal deadline in code. A human compliance officer always reviews,
> edits and signs. Built with FastAPI, Pydantic, React 19 and TypeScript, with 97 automated tests.

## ¿Qué problema resuelve?

Desde el **1 de diciembre de 2026** está en plena vigencia la **Ley 21.719**, que moderniza la protección de
datos personales en Chile (modifica la Ley 19.628). Cada persona puede pedirle a una empresa **saber** qué
datos tiene sobre ella, **corregirlos**, **borrarlos**, **oponerse** a su uso o **llevárselos** a otra empresa
(derechos ARCO+, arts. 5 a 9). Una **Agencia de Protección de Datos Personales** fiscaliza y sanciona.

Para la empresa, cada solicitud tiene que responderse en **30 días corridos** (art. 11), y las infracciones
tienen multas de **hasta 5.000, 10.000 y 20.000 UTM** según su gravedad (art. 35). Las solicitudes llegan en
texto libre y alguien tiene que leer cada una, identificar el derecho, evaluar el riesgo y redactar una
respuesta de fondo, muchas veces con correo, Excel y Word.

**LegalFactorIA convierte cada solicitud en un expediente listo para decidir.** La IA identifica el derecho,
explica la urgencia con los hechos del caso y redacta la resolución; **una persona revisa y firma**. La IA nunca
le responde al ciudadano.

## Demo

| 01 · Formulario ciudadano | 02 · Bandeja del Oficial | 03 · Aprobación |
|:--|:--|:--|
| ![Formulario con un reclamo sintético en texto libre](docs/capturas/captura-01-formulario.png) | ![Bandeja con semáforo de plazos: 3 días en rojo, 8 en ámbar y uno holgado](docs/capturas/captura-02-bandeja.png) | ![Solicitud aprobada con edición del Oficial](docs/capturas/captura-03-aprobado.png) |
| texto libre, sin login | plazo legal + urgencia con su porqué | pendiente → aprobada con un clic |

| 04 · Expediente | 05 · Acta | 06 · Triaje manual |
|:--|:--|:--|
| ![Expediente con el reclamo, la bitácora y el borrador editado](docs/capturas/captura-04-expediente.png) | ![Acta de resolución con bitácora y botones para copiar o descargar](docs/capturas/captura-05-acta.png) | ![Solicitud sin triaje IA, lista para que el Oficial la clasifique](docs/capturas/captura-06-triaje-manual.png) |
| borrador editable · restaurar el de la IA | copiar o descargar el acta | si la IA no responde, decide el Oficial |

* **Portal ciudadano:** <https://legal-factor-ia.vercel.app>. La API corre en el plan gratuito de Render, así que
  la primera visita puede tardar ~1 minuto en despertarla. Usa solo texto ficticio.
* **Panel del Oficial** (`/admin`): pide un token privado, por eso el recorrido completo está en el
  [video](https://www.youtube.com/watch?v=W9Up8VCWg7o) y en las capturas. Para probarlo tú mismo, córrelo en
  local ([más abajo](#correrlo-en-local)).

## Funcionalidades

* **Portal sin fricción:** un solo campo de texto y un acuse con folio y fecha límite.
* **Triaje con IA:** derecho ARCO+, urgencia Alta/Media/Baja **con su justificación** basada en los hechos del
  caso, resumen y borrador de resolución de fondo con los artículos que corresponden.
* **Plazos calculados por el código, no por la IA:** 30 días corridos en hora de Chile, con semáforo de días
  restantes.
* **Humano en el loop:** toda solicitud nace `Pendiente de aprobación humana`; el Oficial edita, aprueba o
  rechaza, y cada paso queda en una **bitácora**. El acta aprobada es inmutable.
* **Degradación segura:** si la IA no responde, la solicitud entra igual en **triaje manual**. Nada se pierde.

## Cómo funciona

```mermaid
flowchart LR
    C["Ciudadano<br/>texto libre"] --> API["FastAPI"]
    API -->|"RUT, correo y móvil<br/>enmascarados"| LLM["Gemini<br/>salida JSON"]
    LLM -->|"validada con Pydantic<br/>y anti-inyección"| API
    API -->|"plazo legal calculado<br/>en código"| B[("Bandeja<br/>en memoria")]
    B --> O["Oficial de Cumplimiento<br/>/admin · token"]
    O -->|"revisa, edita y firma"| A["Acta + bitácora"]
```

Detalle completo (endpoints, modelos, datos, dependencias y límites) en
[`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md).

## Decisiones técnicas destacadas

| Decisión | Por qué |
|:--|:--|
| **Enmascarar PII antes del LLM** (`sanitizar_pii`) | El texto que sale hacia Google no lleva RUT, correo ni móvil; solo el Oficial ve el original |
| **Defensa anti prompt-injection en 3 capas** | El reclamo viaja delimitado como dato no confiable, se sanea y la salida se revisa; si se detecta inyección, la solicitud pasa a triaje manual |
| **Salida estructurada + Pydantic V2** | La IA no genera texto libre confiable: el esquema y los enums se validan siempre |
| **Plazos en código** (`plazos.py`, `America/Santiago`) | La fecha límite es explicable y no depende de que el modelo calcule bien |
| **Modelo de respaldo con presupuesto de ~25 s** | Ante 429, 503 o timeout responde un segundo modelo; si ambos fallan, triaje manual. El ciudadano nunca recibe un 5xx |
| **Token del Oficial fail-closed** | `compare_digest`, `503` si el backend no tiene token, y el token vive solo en `sessionStorage` (nunca en `VITE_*`) |
| **97 tests con el LLM simulado** | Cubren PII, inyección, humano en el loop, plazos, bitácora, auth, CORS, límites de tasa y respaldo, sin gastar cuota |
| **Costo medido, no estimado** | ≈ US$0,0015 por solicitud con `gemini-3.5-flash-lite` (1.815 tokens de entrada y 399 de salida) |

Modelo de amenazas y mapeo a OWASP Top 10 for LLM en [`SECURITY.md`](SECURITY.md).

## Stack

| Capa | Tecnologías |
|:--|:--|
| Frontend | React 19 · Vite 7 · TypeScript · Tailwind CSS 4 · shadcn/ui · React Router |
| Backend | Python 3.14 · FastAPI · Pydantic V2 · `google-genai` |
| IA | Gemini `gemini-3.5-flash-lite` (principal) · `gemini-3.8-flash` (respaldo) |
| Despliegue | Vercel (frontend) · Render (API) |

## Correrlo en local

**Requisitos:** Python 3.14 (también funciona con 3.13) · Node.js `^20.19.0` o `>=22.12.0` · opcional: una clave
gratuita de [Google AI Studio](https://aistudio.google.com/apikey).

```bash
# Backend (puerto 8000)
cd backend
python3 -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env    # completa GOOGLE_API_KEY y ADMIN_TOKEN
python -c "import secrets; print(secrets.token_urlsafe(24))"   # genera un ADMIN_TOKEN
uvicorn main:app --reload --port 8000

# Frontend (puerto 5173, en otra terminal, desde la raíz)
npm install
npm run dev
```

Abre `http://localhost:5173` (portal) y `http://localhost:5173/admin` (panel, con el `ADMIN_TOKEN` que pusiste
en `.env`). Sin `GOOGLE_API_KEY`, todo funciona igual, pero las solicitudes nuevas entran en triaje manual.
Las variables de entorno están descritas en [`backend/.env.example`](backend/.env.example) y en
[`docs/CONTRATO_API.md`](docs/CONTRATO_API.md) §5.

### Tests

```bash
cd backend && python -m unittest test_security_and_api -v   # 97 tests, LLM simulado
npm run typecheck && npm run build                          # frontend
bash scripts/probar_local.sh                                # punta a punta en local, sin llamadas a la IA
```

La integración continua ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) corre los tests del backend y
el typecheck y build del frontend en cada push y pull request.

## Estructura

```
├── src/                      # Frontend React + TypeScript
│   ├── pages/                #   SolicitudPage (ciudadano) · DashboardPage (Oficial)
│   ├── components/           #   admin/ · public/ · shared/ · ui/ (shadcn)
│   └── lib/                  #   types.ts (contrato) · api.ts · acta.ts · plazo.ts
├── backend/                  # FastAPI (único lugar con Python)
│   ├── main.py               #   endpoints · token · CORS · límites · cabeceras
│   ├── arco_service.py       #   prompt legal · anti-inyección · PII · respaldo · almacén
│   ├── schemas.py            #   modelos Pydantic V2
│   ├── plazos.py             #   plazo legal de 30 días corridos (hora de Chile)
│   └── test_security_and_api.py  # 97 tests
├── docs/
│   ├── ARQUITECTURA.md       #   flujo, endpoints, modelos, datos y límites
│   ├── CONTRATO_API.md       #   contrato front ↔ back y variables de entorno
│   ├── ESTANDAR_SOHO.md      #   IA responsable · uso de IA · plan 90 días · mercado · precio
│   ├── productia/            #   contexto del desafío y deck
│   ├── capturas/             #   capturas de la app
│   └── marca/                #   logo y franjas
├── .agents/skills/ley21719-arco/  # marco legal para asistentes de IA
├── scripts/probar_local.sh   # prueba punta a punta sin IA
├── render.yaml · vercel.json # despliegue
├── SECURITY.md · AGENTS.md   # seguridad · reglas del proyecto
└── LICENSE                   # MIT
```

## Documentación

| Documento | Contenido |
|:--|:--|
| [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) | Diagramas, endpoints, modelos, datos, dependencias y límites conocidos |
| [`docs/CONTRATO_API.md`](docs/CONTRATO_API.md) | Contrato entre frontend y backend, códigos de respuesta y variables de entorno |
| [`SECURITY.md`](SECURITY.md) | Modelo de amenazas, OWASP LLM, controles y cumplimiento de la Ley 21.719 |
| [`docs/ESTANDAR_SOHO.md`](docs/ESTANDAR_SOHO.md) | Checklist de IA responsable, declaración de uso de IA, plan a 90 días, mercado y precio |
| [`AGENTS.md`](AGENTS.md) | Reglas del proyecto y marco legal verificado (para personas y asistentes de IA) |
| [`docs/productia/`](docs/productia/README.md) | Contexto del desafío ProductIA, entregables y deck |

## Contexto

Proyecto creado para el desafío **ProductIA** (Estándar SOHO, octubre de 2026): un MVP con IA llevado de la
idea a un prototipo desplegado, con caso de negocio y demo en vivo. Es un **MVP con datos 100 % sintéticos**:
la bandeja vive en memoria y todavía no se usa con datos reales. Lo que falta para producción (persistencia,
usuarios nominativos, proveedor de IA con términos de privacidad de pago) está en el plan a 90 días de
[`docs/ESTANDAR_SOHO.md`](docs/ESTANDAR_SOHO.md) §4. Más detalle en [`docs/productia/`](docs/productia/README.md).

## Equipo

* **Francisco Carrera** ([@Sxnr](https://github.com/Sxnr)): Tech Lead. Backend, IA, seguridad, despliegue y
  frontend final.
* **Joaquín Castillo**: Product Designer. Diseño UI/UX, marca, deck y pitch.

## Uso de IA y licencias

**Uso de IA.** En el producto, el triaje lo genera Google Gemini y siempre lo aprueba una persona. En el
desarrollo usamos asistentes de IA (Claude Code, Claude y OpenCode) con revisión humana de cada cambio. Detalle
en [`docs/ESTANDAR_SOHO.md`](docs/ESTANDAR_SOHO.md) §2.

**Licencias.** Este proyecto está bajo [MIT](LICENSE). Dependencias principales, todas permisivas: FastAPI ·
Pydantic · Uvicorn (MIT) · google-genai (Apache-2.0) · React · Vite · Tailwind CSS · shadcn/ui · Radix UI ·
React Router (MIT) · Lucide (ISC) · tipografías Inter y UnifrakturMaguntia (SIL OFL). Google Gemini se nombra
solo con fines descriptivos.
