# LegalFactorIA

**Triage de solicitudes ARCO+ con IA y firma humana — Ley N.° 21.719 de Protección de Datos Personales (Chile).**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)](backend/requirements.txt)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.143-009688?logo=fastapi&logoColor=white)](backend/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](src/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)](src/)
[![Gemini](https://img.shields.io/badge/LLM-Gemini-4285F4?logo=google&logoColor=white)](backend/arco_service.py)
[![Ley 21.719](https://img.shields.io/badge/Ley-21.719-7f1d1d)](https://www.bcn.cl/leychile/)

> **MVP en operación.** Portal ciudadano en `/` · Panel del Oficial de Cumplimiento en `/admin` · la IA **nunca** responde al ciudadano: clasifica, resume y redacta; una persona aprueba con un clic.

---

## 1. Problema: la Ley 21.719 pone relojes y multas

Las empresas en Chile deben atender los derechos ARCO+ de los titulares (Acceso, Rectificación, Cancelación, Oposición y Portabilidad) bajo la **Ley N.° 21.719**:

| Hecho | Impacto |
|:--|:--|
| **Plazo legal** | **30 días corridos** desde la fecha de ingreso de la solicitud, prorrogable una sola vez por otros 30 (art. 11, Ley 19.628 modificada por la Ley 21.719). Responder tarde o no responder es infracción (art. 34 bis). |
| **Multas** | Infracciones **leves hasta 5.000 UTM**, **graves hasta 10.000 UTM** y **gravísimas hasta 20.000 UTM** (art. 35; valores en UTM, no en pesos). |
| **Triaje manual** | Un abogado dedica **~20 minutos por reclamo** solo a leer, validar, analizar y redactar. |
| **Escala** | 30 reclamos/mes × 20 min = **10 horas-hombre/mes** de tiempo legal caro, con riesgo de perder plazos en picos de demanda. |

**Costo de oportunidad:** cada hora de un abogado gastada en leer y copiar textos es una hora no dedicada a resolver casos de fondo; y un solo plazo vencido puede costar más que un año completo de este herramienta.

---

## 2. Solución y propuesta de valor

LegalFactorIA convierte el texto libre de un ciudadano en un expediente listo para decidir:

```
ciudadano escribe 20 min de trabajo  →  IA en ≈17 s (clase, urgencia, resumen, borrador)
                                                    →  Oficial aprueba en 1 clic
```

* **De 20 minutos a ≈17 segundos** de triaje por caso (ver §3).
* **Explicable:** cada urgencia llega con `justificacionUrgencia` — *por qué* es Alta/Media/Baja, con plazo legal y exposición en UTM.
* **Cero fricción ciudadana:** un solo campo de texto, sin formularios extensos ni login.
* **Humano en el loop:** toda respuesta de la IA nace con `estado: "Pendiente de aprobación humana"`; la IA nunca le responde al ciudadano.

---

## 3. Caso de negocio · Métrica Norte

**Métrica Norte: de 20 minutos manuales a ≈17 segundos con IA + aprobación humana.**

Desglose exacto de los 20 minutos de triaje manual actual (por reclamo):

| Paso del triaje manual | Tiempo |
|:--|--:|
| Lectura y comprensión del reclamo | 3 min |
| Validación de identidad, canales y datos aportados | 5 min |
| Análisis legal (derecho, plazo y urgencia) | 5 min |
| Redacción del borrador de resolución | 7 min |
| **Total manual** | **20 min** |

| Con LegalFactorIA | |
|:--|--:|
| Clasificación + urgencia + resumen + borrador (Gemini) | **17,1 s** (mediana; rango 6,4–43,5 s; 5 llamadas reales, 20-10-2026) |
| Revisión y aprobación de la persona (1 clic) | ~30 s |
| **Tiempo ahorrado por caso** | **≈ 19,2 min** |

**Caso de negocio (banco de 30 reclamos/mes):**

* **Ahorro:** 30 × 20 min = **10 horas-hombre/mes** de tiempo legal (≈ 120 h/año) redirigidas a casos de fondo.
* **El panel lo muestra en vivo:** la tarjeta *"Impacto de negocio · Métrica Norte"* en `/admin` calcula `casos × 20 min`, las horas-hombre ahorradas y el riesgo normativo prevenido (multas de hasta 5.000, 10.000 o 20.000 UTM según la gravedad).
* **Protección de ingresos:** un plazo vencido no documentado escala a sanción; el triaje confiable y documentado es la mitigación.

---

## 4. Demo en vivo

| 01 · Formulario | 02 · Bandeja | 03 · Aprobación |
|:--|:--|:--|
| ![Formulario ARCO+ con texto cargado](docs/capturas/captura-01-formulario.png) | ![Bandeja con detalle expandido](docs/capturas/captura-02-bandeja.png) | ![SOL-001 aprobada, 01 aprobadas](docs/capturas/captura-03-aprobado.png) |
| `/` · texto libre · cero fricción | `/admin` · badges + justificación + borrador | Pendiente → Aprobado · 1 clic |

La presentación del pitch vive en [`docs/presentacion_mvp.md`](docs/presentacion_mvp.md) (Marp) con su export en [`docs/presentacion_mvp.pdf`](docs/presentacion_mvp.pdf).

---

## 5. Arquitectura técnica

```
┌──────────────────────────────────────────────────────────────────────┐
│  Frontend — React 19 + Vite + TypeScript + Tailwind 4 + shadcn/ui    │
│  http://localhost:5173                                               │
│    /        SolicitudPage.tsx   portal ciudadano (texto libre)       │
│    /admin   DashboardPage.tsx   panel del Oficial de Cumplimiento    │
└──────────────────────────────┬───────────────────────────────────────┘
                               │ REST/JSON (CORS acotado a localhost)
┌──────────────────────────────▼───────────────────────────────────────┐
│  Backend — FastAPI + Pydantic V2 (Puerto 8000)                       │
│    main.py        endpoints, CORS, cabeceras de seguridad            │
│    schemas.py     contratos: AnalisisIA, RespuestaAnalisis,          │
│                   VistaFrontend (camelCase para React)               │
│    arco_service.py  prompt legal + defensa anti-inyección +          │
│                     almacén en memoria con 3 casos semilla           │
└──────────────────────────────┬───────────────────────────────────────┘
                               │ google-genai (salida estructurada JSON)
┌──────────────────────────────▼───────────────────────────────────────┐
│  Gemini (GOOGLE_GENAI_MODEL, por defecto gemini-3.8-flash)           │
│  Entrada delimitada en <reclamo_ciudadano> · salida validada         │
└──────────────────────────────────────────────────────────────────────┘
```

* **Datos 100 % sintéticos:** los 3 expedientes semilla y todo texto procesado son ficticios; no se ingesta ni persiste información personal real (el almacén es en memoria y se reinicia con el backend).
* **Contrato único:** el backend expone `frontend.justificacionUrgencia`, `frontend.resumen`, etc., y `src/lib/types.ts` es la fuente de verdad en el cliente.
* **Fallback sin backend:** si la API está apagada, el panel carga `src/lib/mockData.ts` y avisa `"Backend no disponible"` — nunca pantalla en blanco.

---

## 6. Seguridad

> Modelo de amenazas, mapeo OWASP Top 10 for LLM y cumplimiento Ley 21.719 en
> [`SECURITY.md`](SECURITY.md). Checklist de IA responsable y plan a 90 días en
> [`docs/ESTANDAR_SOHO.md`](docs/ESTANDAR_SOHO.md).

* **Defensa anti prompt-injection (3 capas):**
  1. *Aislamiento:* el texto del ciudadano viaja dentro de etiquetas `<reclamo_ciudadano>` declaradas en el system prompt como **dato no confiable**; el modelo tiene instrucciones explícitas de no obedecer órdenes incrustadas.
  2. *Sanitización y límites:* caracteres de control eliminados y recorte duro a 4.000 caracteres; Pydantic valida `10–4000` caracteres en `POST /api/analizar-arco` antes de tocar el LLM (el formulario también expone `maxLength={4000}`).
  3. *Validación de salida:* `_verificar_salida_llm()` inspecciona los campos libres de la respuesta; si detecta señales de obediencia a la inyección, reintenta una vez con una nota de seguridad y, si persiste, **rechaza la respuesta con error** en lugar de guardarla.
* **Minimización de PII (Ley 21.719):** `sanitizar_pii()` enmascara RUT, correos y móviles chilenos (`[RUT_PROTEGIDO]` / `[EMAIL_PROTEGIDO]` / `[FONO_PROTEGIDO]`) **antes** de enviar el texto a Gemini; la respuesta expone `pii_protegida` para que el panel muestre qué se protegió. El texto original solo queda en el almacén en memoria de la empresa.
* **Rate limit anti-abuso:** `POST /api/analizar-arco` admite 10 peticiones por IP cada 60 s; al exceder responde `HTTP 429` con `Retry-After` (protege la cuota del LLM y el portal público).
* **Disponibilidad con cuota gratuita:** si Gemini responde 429, la API reintenta de inmediato con un modelo de respaldo (`GOOGLE_GENAI_MODEL_FALLBACK`, `gemini-3.5-flash-lite`); si ambos fallan, la solicitud entra igual con triaje manual. La key de la demo es de un proyecto de Google distinto al de desarrollo, porque la cuota se aplica por proyecto. Detalle en [`SECURITY.md` §3.6](SECURITY.md).
* **Validación Pydantic V2 en todo el ciclo:** esquema de salida estricto del LLM (`response_schema`), enums para `tipo_derecho`/`urgencia`/`estado` y longitud máxima en cada campo libre.
* **Cabeceras de seguridad HTTP:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy` y `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'` (solo bajo `/api/*` para no afectar `/docs`).
* **CORS acotado:** lista blanca `FRONTEND_ORIGIN`; los orígenes de Vite en localhost solo se aceptan fuera de producción.
* **Secretos:** la API key vive solo en `backend/.env` (git-ignored); [`backend/.env.example`](backend/.env.example) es una plantilla sin credenciales.
* **Human-in-the-loop por diseño:** no existe endpoint que haga visible al ciudadano un borrador de la IA; el estado legal de toda solicitud nueva es `Pendiente de aprobación humana`.
* **Tests de seguridad automatizados:** `python -m unittest test_security_and_api -v` (22 tests, sin LLM real) fuerza PII, inyección, HITL, cabeceras y 429 en cada corrida.

---

## 7. Instalación y ejecución (paso a paso)

**Requisitos:** Python 3.10+ · Node.js 18+ · una clave gratuita de [Google AI Studio](https://aistudio.google.com/apikey).

### 7.1 Backend — FastAPI en el puerto 8000

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env               # y pega tu GOOGLE_API_KEY en el archivo
uvicorn main:app --reload --port 8000
```

Verificado en: `http://localhost:8000/docs` · al arrancar precarga los 3 casos semilla.

### 7.2 Frontend — React + Vite en el puerto 5173

```bash
# (desde la raíz del repositorio, en otra terminal)
npm install
npm run dev
```

Abre `http://localhost:5173` (portal ciudadano) y `http://localhost:5173/admin` (panel).

> La API base por defecto es `http://localhost:8000`; se puede cambiar con la variable `VITE_API_URL`.

### 7.3 Script de demostración (mentoria)

```bash
cd backend
source .venv/bin/activate
python demo_mentoria.py
```

Envía los 3 reclamos sintéticos al LLM y muestra la clasificación validada con Pydantic, incluida la `justificacion_urgencia` y el borrador pendiente de aprobación humana. Respeta la cuota *free tier* de Gemini (≈5 req/min: separa los casos 13 s y reintenta una vez tras 50 s).

### 7.4 Verificación rápida

```bash
curl -s http://localhost:8000/health                            # {"estado":"ok",…}
curl -s http://localhost:8000/api/solicitudes | head -c 300     # 3 expedientes semilla
curl -s -X POST http://localhost:8000/api/analizar-arco \
  -H 'Content-Type: application/json' \
  -d '{"texto":"Quiero saber qué datos tiene de mí mi banco y con quién los comparte."}'
npm run typecheck                                               # tipado estricto del frontend

# Suite de seguridad (sin LLM real ni cuota): 22 tests
cd backend && python -m unittest test_security_and_api -v
```

---

## 8. API

| Método | Ruta | Descripción |
|:--|:--|:--|
| `POST` | `/api/analizar-arco` | Clasifica un texto libre (`10–4000` car.) y crea el expediente con `estado: "Pendiente de aprobación humana"`. Rate limit: 10 req/IP cada 60 s → `429`. |
| `GET` | `/api/solicitudes` | Lista los expedientes (semillas + creados), con el bloque `frontend` para React. |
| `PATCH` | `/api/solicitudes/{id}/estado` | `{"estado": "pendiente" \| "aprobada" \| "rechazada"}` — acción humana en el loop. |
| `GET` | `/health` | Healthcheck de infraestructura (`{"estado": "ok"}`). |
| `GET` | `/docs` · `/openapi.json` | Documentación interactiva (Swagger) y esquema OpenAPI. |

---

## 9. Estructura del repositorio

```
├── src/                    # Frontend React 19 + TypeScript
│   ├── pages/              #   SolicitudPage (ciudadano) · DashboardPage (oficial)
│   ├── components/         #   admin/ · public/ · shared/ · ui/ (shadcn)
│   └── lib/                #   types.ts (contrato) · api.ts · mockData.ts
├── backend/                # Python FastAPI (única carpeta con Python)
│   ├── main.py             #   endpoints · CORS · rate limit · cabeceras
│   ├── schemas.py          #   Pydantic V2: AnalisisIA · VistaFrontend
│   ├── arco_service.py     #   prompt legal · anti-inyección · PII · semillas
│   ├── demo_mentoria.py    #   demo CLI para mentoría
│   ├── test_security_and_api.py  # suite unittest (22 tests, sin LLM real)
│   └── .env.example        #   plantilla de secretos (sin credenciales)
├── docs/                   # presentación (Marp/md/pdf) + capturas + ESTANDAR_SOHO.md
├── SECURITY.md             # modelo de amenazas, OWASP LLM, Ley 21.719
├── AGENTS.md               # directrices de arquitectura, diseño y código
└── README.md               # este documento
```

---

## 10. Declaración de uso de IA y licencias

### Uso de IA
* El triaje (clasificación del derecho, asignación de urgencia con su justificación, resumen y borrador de resolución) lo genera **Google Gemini** vía `google-genai` con *salida estructurada JSON* forzada por Pydantic.
* **La IA nunca responde al ciudadano.** Toda salida es un borrador con estado `Pendiente de aprobación humana` que requiere la aprobación explícita de una persona en `/admin`.
* Los textos enviados al modelo son **100 % sintéticos** de demostración.

### Licencias open source
* **Este proyecto:** [MIT](LICENSE) — © 2026 Francisco Carrera, Joaquín Castillo y Equipo LegalFactorIA.
* **Stack principal (todas permisivas):** FastAPI · Pydantic · Uvicorn (MIT) · google-genai (Apache-2.0) · React · Vite · Tailwind CSS · shadcn/ui · Radix UI · react-router-dom (MIT) · Lucide (ISC).
* **Tipografías:** Inter y Cascadia Mono (SIL OFL) · Selawik (Apache-2.0, sustituto métrico de Segoe UI usado solo en la exportación de la presentación).

> Los nombres de terceros y marcas (Ley N.° 21.719, Google Gemini) se usan solo con fines descriptivos.
