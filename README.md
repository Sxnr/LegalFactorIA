# LegalFactorIA

**Triage de solicitudes ARCO+ con IA y firma humana — Ley N.° 21.719 de Protección de Datos Personales (Chile).**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.14-3776AB?logo=python&logoColor=white)](backend/requirements.txt)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.143-009688?logo=fastapi&logoColor=white)](backend/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](src/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)](src/)
[![Gemini](https://img.shields.io/badge/LLM-Gemini-4285F4?logo=google&logoColor=white)](backend/arco_service.py)
[![Ley 21.719](https://img.shields.io/badge/Ley-21.719-7f1d1d)](https://www.bcn.cl/leychile/)

> **MVP en operación.** Portal ciudadano en `/` · Panel del Oficial de Cumplimiento en `/admin` · la IA **nunca** responde al ciudadano: clasifica, resume y redacta; una persona aprueba con un clic.

| Entrega | Enlace |
|:--|:--|
| Aplicación pública (portal ciudadano) | <https://legal-factor-ia.vercel.app> |
| Panel del Oficial (pide el token del Oficial) | <https://legal-factor-ia.vercel.app/admin> |
| API (versión desplegada: `commit` y `rama`) | <https://legalfactoria-api.onrender.com/api/estado> |
| Video demo (≤ 5 min) | <https://www.youtube.com/watch?v=W9Up8VCWg7o> · respaldo: [`docs/video/LegalFactorIA_demo.mp4`](docs/video/LegalFactorIA_demo.mp4) |
| Deck del pitch (≤ 10 láminas) | `docs/presentacion_mvp.pdf` (+ su editable) · _pendiente de subir_ |
| Checklist de los 8 entregables SOHO | [`docs/entrega-final/ENTREGABLES.md`](docs/entrega-final/ENTREGABLES.md) |

La API usa el plan gratuito de Render: la primera visita tras 15 min sin uso puede tardar hasta ~1 min en
despertar (la aplicación lo avisa y reintenta). Datos 100 % sintéticos.

---

## 1. Problema: la Ley 21.719 pone relojes y multas

Las empresas en Chile deben atender los derechos ARCO+ de los titulares (Acceso, Rectificación, Cancelación, Oposición y Portabilidad) bajo la **Ley N.° 21.719**:

| Hecho | Impacto |
|:--|:--|
| **Plazo legal** | **30 días corridos** desde la fecha de ingreso de la solicitud, prorrogable una sola vez por otros 30 (art. 11, Ley 19.628 modificada por la Ley 21.719). Responder tarde o no responder es infracción (art. 34 bis). |
| **Multas** | Infracciones **leves hasta 5.000 UTM**, **graves hasta 10.000 UTM** y **gravísimas hasta 20.000 UTM** (art. 35; valores en UTM, no en pesos). |
| **Triaje manual** | Cada reclamo hay que leerlo, identificar el derecho, evaluar el riesgo y redactar una respuesta de fondo: trabajo legal repetitivo. |
| **Escala** | Con volumen, el triaje manual compite con los casos de fondo y aumenta el riesgo de perder plazos en picos de demanda. |

**Costo de oportunidad:** cada hora de un abogado gastada en leer y copiar textos es una hora no dedicada a resolver casos de fondo; y un solo plazo vencido puede costar más que un año completo de este herramienta.

---

## 2. Solución y propuesta de valor

LegalFactorIA convierte el texto libre de un ciudadano en un expediente listo para decidir:

```
ciudadano escribe  →  IA prepara el expediente (derecho, urgencia, resumen, resolución)
                  →  Oficial revisa, edita si quiere y firma
```

* **Borrador listo para revisión al ingresar:** derecho identificado, urgencia explicada con los hechos del caso y resolución de fondo redactada.
* **Explicable:** cada urgencia llega con `justificacionUrgencia` — *por qué* es Alta/Media/Baja, con plazo legal y exposición en UTM.
* **Cero fricción ciudadana:** un solo campo de texto, sin formularios extensos ni login.
* **Humano en el loop:** toda respuesta de la IA nace con `estado: "Pendiente de aprobación humana"`; la IA nunca le responde al ciudadano.

---

## 3. Caso de negocio · Métrica Norte

**Métrica Norte (se mide en el piloto del plan a 90 días):** que el Oficial apruebe resoluciones propuestas por la IA, con o sin edición, y que todas salgan dentro del plazo legal. Nadie ha usado todavía el sistema en trabajo real, por eso no publicamos cifras de tiempo ni de ahorro: el piloto mide el tiempo real de revisión, el % de resoluciones aprobadas sin edición (indicador del panel) y el % respondidas dentro de plazo. La medición técnica interna de la IA está en [`docs/ARQUITECTURA.md` §7](docs/ARQUITECTURA.md).

**Mercado:** 56.342 empresas medianas y grandes en Chile (Mediana 38.354 + Grande 17.988; SII, año comercial 2024, cifras preliminares). Enfoque inicial: medianas con muchos datos de clientes (retail, salud, financiera). Competencia y posicionamiento en [`docs/ESTANDAR_SOHO.md` §5](docs/ESTANDAR_SOHO.md).

**Caso de negocio:**

* **Trabajo legal en lo de fondo:** el triaje repetitivo (leer, identificar el derecho, redactar) lo prepara la IA; la persona revisa y firma. El ahorro real se mide en el piloto.
* **El panel lo muestra:** la tarjeta *"Cada solicitud llega lista para decidir"* en `/admin` resume lo que recibe el Oficial (borrador listo para revisión, plazo legal de 30 días corridos y exposición a multas de hasta 20.000 UTM).
* **Protección de ingresos:** un plazo vencido no documentado escala a sanción; el triaje confiable y documentado es la mitigación.

---

## 4. Demo en vivo

Capturas a 1440×900 contra el backend local, con datos sintéticos.

| 01 · Formulario | 02 · Bandeja | 03 · Aprobación |
|:--|:--|:--|
| ![Formulario ARCO+ con un reclamo sintético escrito y el marco legal (arts. 5 a 9, 30 días corridos)](docs/capturas/captura-01-formulario.png) | ![Bandeja del Oficial con el semáforo de plazo: SOL-001 quedan 3 días en rojo, SOL-002 quedan 8 en ámbar, SOL-003 holgado](docs/capturas/captura-02-bandeja.png) | ![SOL-001 aprobada con edición del Oficial, aviso de confirmación y plazo cerrado](docs/capturas/captura-03-aprobado.png) |
| `/` · texto libre · cero fricción | `/admin` · plazo + urgencia con su porqué | Pendiente → Aprobada · 1 clic |

| 04 · Expediente | 05 · Acta | 06 · Triaje manual |
|:--|:--|:--|
| ![Expediente de SOL-001 con el reclamo, la bitácora en hora de Chile y el borrador editado marcado como Modificado](docs/capturas/captura-04-expediente.png) | ![Resolución aprobada de SOL-001 con la bitácora completa y los botones Copiar acta y Descargar acta-SOL-001.txt](docs/capturas/captura-05-acta.png) | ![SOL-004 sin triaje IA: derecho Por clasificar, motivo para el Oficial y editor vacío para redactar la resolución](docs/capturas/captura-06-triaje-manual.png) |
| borrador editable · "Restaurar borrador IA" | copiar o descargar `.txt` | si la IA no responde, decide el Oficial |

El deck final del pitch irá en `docs/presentacion_mvp.pdf` (pendiente de subir); ver la tabla de entrega al inicio de este README.

---

## 5. Arquitectura técnica

> Flujo completo (diagrama Mermaid), endpoints, modelos, datos, dependencias y límites conocidos en
> [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md). Contrato front ↔ back en
> [`docs/entrega-final/CONTRATO_API.md`](docs/entrega-final/CONTRATO_API.md).

```
┌──────────────────────────────────────────────────────────────────────┐
│  Frontend — React 19 + Vite 7 + TypeScript + Tailwind 4 + shadcn/ui  │
│    /        SolicitudPage.tsx   portal ciudadano (texto libre)       │
│    /admin   DashboardPage.tsx   panel del Oficial de Cumplimiento    │
└──────────────────────────────────────────────────────────────────────┘
                               │ REST/JSON · CORS por lista blanca · X-Admin-Token
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  Backend — FastAPI + Pydantic V2 (puerto 8000)                       │
│    main.py          endpoints · token del Oficial · CORS · límites   │
│    arco_service.py  prompt legal · PII · anti-inyección · respaldo   │
│                     de modelo · almacén en memoria · bitácora        │
│    schemas.py       contratos Pydantic (AnalisisIA, VistaFrontend…)  │
│    plazos.py        plazo legal de 30 días corridos (hora de Chile)  │
└──────────────────────────────────────────────────────────────────────┘
                               │ google-genai · salida JSON validada · espera máx. ~25 s
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  Gemini principal: gemini-3.5-flash-lite                             │
│  Respaldo ante 429 o 503: gemini-3.8-flash (razonamiento low)        │
│  Si ambos fallan → la solicitud entra igual, con triaje manual       │
└──────────────────────────────────────────────────────────────────────┘
```

* **Datos 100 % sintéticos:** los 3 expedientes semilla y todo texto procesado son ficticios; no se ingesta ni persiste información personal real (el almacén es en memoria y se reinicia con el backend).
* **Contrato único:** el backend expone el bloque `frontend` (camelCase) y `src/lib/types.ts` es su espejo en el cliente; los cambios se acuerdan primero en [`CONTRATO_API.md`](docs/entrega-final/CONTRATO_API.md) y solo son aditivos.
* **Fallback sin backend:** si la API no responde, el panel carga `src/lib/mockData.ts` y avisa `"Backend no disponible"` — nunca pantalla en blanco.
* **Integración pendiente:** el frontend aún no envía `X-Admin-Token`; hasta que lo haga, la bandeja real responde 401 y el panel muestra los datos de prueba.

---

## 6. Seguridad

> Modelo de amenazas, mapeo OWASP Top 10 for LLM y cumplimiento Ley 21.719 en
> [`SECURITY.md`](SECURITY.md). Checklist de IA responsable y plan a 90 días en
> [`docs/ESTANDAR_SOHO.md`](docs/ESTANDAR_SOHO.md).

* **Defensa anti prompt-injection (3 capas):**
  1. *Aislamiento:* el texto del ciudadano viaja dentro de etiquetas `<reclamo_ciudadano>` declaradas en el system prompt como **dato no confiable**; el modelo tiene instrucciones explícitas de no obedecer órdenes incrustadas.
  2. *Sanitización y límites:* caracteres de control eliminados y recorte duro a 4.000 caracteres; Pydantic valida `10–4000` caracteres en `POST /api/analizar-arco` antes de tocar el LLM (el formulario también expone `maxLength={4000}`).
  3. *Validación de salida:* `_verificar_salida_llm()` inspecciona los campos libres de la respuesta; si detecta señales de obediencia a la inyección, reintenta una vez con una nota de seguridad y, si persiste, **descarta la salida**: la solicitud entra con triaje manual, sin el texto sospechoso.
* **Minimización de PII (Ley 21.719):** `sanitizar_pii()` enmascara RUT, correos y móviles chilenos (`[RUT_PROTEGIDO]` / `[EMAIL_PROTEGIDO]` / `[FONO_PROTEGIDO]`) **antes** de enviar el texto a Gemini; la respuesta expone `pii_protegida` para que el panel muestre qué se protegió. El texto original solo queda en el almacén en memoria de la empresa.
* **Acceso del Oficial:** `GET /api/solicitudes`, `PATCH /api/solicitudes/{id}/estado` y `POST /api/demo/reset` exigen el header `X-Admin-Token` (comparado en tiempo constante); sin `ADMIN_TOKEN` configurado responden `503` (fail-closed). El formulario ciudadano y `/health` siguen públicos.
* **Rate limit anti-abuso:** `POST /api/analizar-arco` admite 10 peticiones por IP cada 60 s; al exceder responde `HTTP 429` con `Retry-After` (protege la cuota del LLM y el portal público). El reset de la demo tiene un cupo propio de 3 cada 60 s.
* **Disponibilidad con cuota gratuita:** si el modelo principal responde 429 (sin cuota) o 503 (sobrecarga), o no responde en 8 s, la API reintenta de inmediato con un modelo de respaldo (`GOOGLE_GENAI_MODEL_FALLBACK`, `gemini-3.8-flash`); si ambos fallan, la solicitud entra igual con triaje manual. La key de la demo es de un proyecto de Google distinto al de desarrollo, porque la cuota se aplica por proyecto. Detalle en [`SECURITY.md` §3.6](SECURITY.md).
* **Validación Pydantic V2 en todo el ciclo:** esquema de salida estricto del LLM (`response_schema`), enums para `tipo_derecho`/`urgencia`/`estado` y longitud máxima en cada campo libre.
* **Cabeceras de seguridad HTTP:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy` y `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'` (solo bajo `/api/*` para no afectar `/docs`).
* **CORS acotado:** lista blanca `FRONTEND_ORIGIN`; los orígenes de Vite en localhost solo se aceptan fuera de producción.
* **Secretos:** `GOOGLE_API_KEY` y `ADMIN_TOKEN` viven solo en `backend/.env` (git-ignored) en local y en el dashboard de Render en producción; [`backend/.env.example`](backend/.env.example) es una plantilla sin credenciales.
* **Human-in-the-loop por diseño:** no existe endpoint que haga visible al ciudadano un borrador de la IA; el estado legal de toda solicitud nueva es `Pendiente de aprobación humana`. Resolver una solicitud ya resuelta responde `409` (acta inmutable); reabrirla conserva el último borrador; cada paso queda en `frontend.bitacora`.
* **Plazos por código, no por el LLM:** `plazos.py` calcula el vencimiento (30 días corridos desde la fecha de ingreso, en hora de Chile) y el artículo aplicable.
* **Tests automatizados:** `python -m unittest test_security_and_api -v` corre **97 tests** con el LLM simulado (sin cuota): PII, inyección, HITL, plazos, bitácora, token del Oficial, CORS, límites de tasa, presupuesto de espera, modelo de respaldo, triaje manual y contenido legal.

---

## 7. Instalación y ejecución (paso a paso)

**Requisitos:** Python 3.14 (verificado con 3.14.8, la misma versión que usa Render) · Node.js `^20.19.0` o `>=22.12.0` (lo exige Vite 7.3.7; verificado con Node 26.11.1) · una clave gratuita de [Google AI Studio](https://aistudio.google.com/apikey).

### 7.1 Backend — FastAPI en el puerto 8000

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt    # versiones fijadas
cp .env.example .env               # completa GOOGLE_API_KEY y ADMIN_TOKEN (ver §7.5)
python -c "import secrets; print(secrets.token_urlsafe(24))"   # genera un ADMIN_TOKEN
uvicorn main:app --reload --port 8000
```

Verificado en: `http://localhost:8000/docs` · al arrancar precarga los 3 casos semilla. Sin `ADMIN_TOKEN`, la bandeja responde `503` a propósito (fail-closed); con `DEMO_MODE=true` se habilita el reset de la demo.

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

Envía los 3 reclamos sintéticos al LLM (**3 llamadas reales: consume cuota gratuita**) y muestra la clasificación validada con Pydantic, incluida la `justificacion_urgencia`, el borrador pendiente de aprobación humana y qué modelo respondió. Separa los casos 13 s y reintenta una vez tras 50 s.

### 7.4 Verificación rápida

```bash
curl -s http://localhost:8000/health                                       # {"estado":"ok",…}
curl -s -H "X-Admin-Token: $ADMIN_TOKEN" http://localhost:8000/api/solicitudes | head -c 300   # 3 semillas
# 1 llamada real a Gemini (consume cuota gratuita):
curl -s -X POST http://localhost:8000/api/analizar-arco \
  -H 'Content-Type: application/json' \
  -d '{"texto":"Quiero saber qué datos tiene de mí mi banco y con quién los comparte."}'
npm run typecheck && npm run build                                         # frontend: tipos y build

# Suite del backend (LLM simulado, sin cuota): 97 tests
cd backend && python -m unittest test_security_and_api -v
```

### 7.5 Variables de entorno

Fuente: [`backend/.env.example`](backend/.env.example) (local) y [`render.yaml`](render.yaml) (producción).

| Variable | Local (`.env.example`) | Render (`render.yaml`) | Para qué sirve |
|:--|:--|:--|:--|
| `GOOGLE_API_KEY` | tu clave | secreto (`sync: false`) | key de Gemini; la de la demo, de un proyecto distinto al de desarrollo |
| `GOOGLE_GENAI_MODEL` | `gemini-3.5-flash-lite` | `gemini-3.5-flash-lite` | modelo principal |
| `GOOGLE_GENAI_MODEL_FALLBACK` | `gemini-3.8-flash` | `gemini-3.8-flash` | modelo de respaldo ante 429 o 503; `ninguno` lo desactiva |
| `GEMINI_THINKING_LEVEL` | sin definir | sin definir | opcional: reemplaza el razonamiento del modelo principal (`minimal`, `low`, `medium`, `high` o `modelo`); sin definir, cada modelo usa el nivel medido para él (`gemini-3.8-flash`: `low`) |
| `FRONTEND_ORIGIN` | `http://localhost:5173` | secreto (`sync: false`) | orígenes CORS; en producción, la URL de Vercel |
| `ENTORNO` | `desarrollo` | `produccion` | `produccion` deja fuera los orígenes localhost |
| `ADMIN_TOKEN` | vacío (→ `503`) | secreto (`sync: false`) | token del Oficial (`X-Admin-Token`) |
| `DEMO_MODE` | `false` | `true` | habilita `POST /api/demo/reset` |
| `PYTHON_VERSION` | — | `3.14.8` | versión de Python en Render |
| `VITE_API_URL` (frontend) | `http://localhost:8000` por defecto | — (se configura en Vercel) | URL de la API; se lee al hacer el build |
| `VITE_DEMO_MODE` (frontend) | sin definir | — (se configura en Vercel) | `true` muestra el botón "Reiniciar demo" en `/admin` (si el backend responde `404`, se oculta); se lee al hacer el build |

### 7.6 Despliegue (Render + Vercel)

Estado: **configurado, aún sin URL pública**.

1. **Backend en Render:** crear un *Blueprint* desde el repositorio ([`render.yaml`](render.yaml)) y cargar los secretos `GOOGLE_API_KEY`, `ADMIN_TOKEN` y `FRONTEND_ORIGIN`. Arranca con `uvicorn main:app --host 0.0.0.0 --port $PORT --proxy-headers --forwarded-allow-ips="*"` en un solo proceso (la bandeja vive en memoria) y usa `/health` como healthcheck.
2. **Frontend en Vercel:** build `npm run build`, salida `dist/`, y `VITE_API_URL` con la URL pública de Render (cambiarla exige un nuevo build). [`vercel.json`](vercel.json) reescribe todas las rutas a `index.html`, para que `/admin` cargue al abrirla directo.
3. **Checks después del deploy, sin llamar al LLM:** `/health` responde · `/admin` carga directo · CORS acepta el dominio de Vercel · 4 `POST /api/demo/reset` seguidos desde una red → el 4.º da `429`, y desde otra red → `200` (límite por IP real).
4. **Antes de presentar:** el plan gratuito de Render duerme el servicio tras 15 minutos sin tráfico y despertarlo toma cerca de un minuto; conviene abrir `/health` antes de la demo. Cada reinicio vuelve a las 3 semillas.

Verificado en local: `pip install -r requirements.txt` en un venv limpio con Python 3.14.8, los 97 tests y el arranque con el comando de Render (re-verificado el 23-10-2026).

---

## 8. API

| Método | Ruta | Acceso | Descripción |
|:--|:--|:--|:--|
| `POST` | `/api/analizar-arco` | público · 10 req/IP cada 60 s → `429` | Clasifica un texto libre (`10–4000` car.) y crea el expediente con `estado: "Pendiente de aprobación humana"`. Si el LLM falla, igual responde `200` con `triaje_manual: true` (nunca `5xx`). Espera máxima ~25 s. |
| `GET` | `/api/solicitudes` | `X-Admin-Token` | Bandeja del Oficial (semillas + creadas) con el bloque `frontend`, el plazo legal recalculado y la bitácora. `401` / `503`. |
| `PATCH` | `/api/solicitudes/{id}/estado` | `X-Admin-Token` | `{"estado": "pendiente" \| "aprobada" \| "rechazada", "borrador_resolucion"?: "…"}`. `409` si ya estaba resuelta · `422` si el borrador no es válido o es un triaje manual sin resolución · `404`. |
| `POST` | `/api/demo/reset` | `DEMO_MODE=true` + `X-Admin-Token` · 3 req/IP cada 60 s | Vuelve a las 3 semillas pendientes y reinicia los folios. `404` fuera de la demo. |
| `GET` | `/health` | público | Healthcheck de infraestructura (`{"estado": "ok", …}`). |
| `GET` | `/api/estado` | público | Igual que `/health`, con `commit` y `rama` desplegados (Render); es el que usa el frontend para despertar el servidor (los bloqueadores de anuncios cortan `/health`). |
| `GET` | `/docs` · `/openapi.json` | público | Documentación interactiva (Swagger) y esquema OpenAPI. |

Detalle de campos, códigos y reglas en [`docs/entrega-final/CONTRATO_API.md`](docs/entrega-final/CONTRATO_API.md).

---

## 9. Estructura del repositorio

```
├── src/                    # Frontend React 19 + TypeScript
│   ├── pages/              #   SolicitudPage (ciudadano) · DashboardPage (oficial)
│   ├── components/         #   admin/ · public/ · shared/ · ui/ (shadcn)
│   └── lib/                #   types.ts (contrato) · api.ts · mockData.ts
├── backend/                # Python FastAPI (única carpeta con Python)
│   ├── main.py             #   endpoints · token del Oficial · CORS · límites · cabeceras
│   ├── schemas.py          #   Pydantic V2: AnalisisIA · VistaFrontend · PlazoLegal · bitácora
│   ├── arco_service.py     #   prompt legal · anti-inyección · PII · respaldo · almacén · semillas
│   ├── plazos.py           #   plazo legal de 30 días corridos (hora de Chile)
│   ├── demo_mentoria.py    #   demo CLI para mentoría (llamadas reales)
│   ├── test_security_and_api.py  # suite unittest (97 tests, LLM simulado)
│   ├── requirements.txt    #   dependencias con versión fijada
│   └── .env.example        #   plantilla de secretos (sin credenciales)
├── docs/
│   ├── ARQUITECTURA.md     #   flujo, endpoints, modelos, datos y límites
│   ├── ESTANDAR_SOHO.md    #   checklist responsable · uso de IA · plan 90 días · mercado · precio
│   ├── entrega-final/
│   │   ├── CONTRATO_API.md #   contrato front ↔ back
│   │   └── ENTREGABLES.md  #   checklist de los 8 entregables SOHO
│   ├── capturas/           #   6 capturas 1440×900 de la app (§4)
│   └── marca/              #   logo (sin fondo y circular) y franjas decorativas
├── scripts/probar_local.sh # prueba de punta a punta sin llamadas a la IA
├── render.yaml             # despliegue del backend en Render
├── vercel.json             # despliegue del frontend en Vercel (rutas → index.html)
├── SECURITY.md             # modelo de amenazas, OWASP LLM, Ley 21.719
├── AGENTS.md               # directrices de arquitectura, diseño, reglas y marco legal
├── LICENSE                 # MIT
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
