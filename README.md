# LegalFactorIA

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.14-3776AB?logo=python&logoColor=white)](backend/requirements.txt)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.143-009688?logo=fastapi&logoColor=white)](backend/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](src/)
[![Gemini](https://img.shields.io/badge/LLM-Gemini-4285F4?logo=google&logoColor=white)](backend/arco_service.py)
[![Ley 21.719](https://img.shields.io/badge/Ley-21.719-7f1d1d)](https://www.bcn.cl/leychile/navegar?idNorma=1209272)

**LegalFactorIA recibe en texto libre las solicitudes de las personas sobre sus datos personales y le entrega al
Oficial de Cumplimiento un expediente listo para decidir.** La IA clasifica, explica la urgencia y redacta la
resolución; **una persona revisa y firma**: la IA nunca le responde al ciudadano.

---

## 1. El problema y qué resuelve

**Qué regula la ley.** La Ley N.° 21.719 modifica la Ley 19.628 de protección de datos personales y entra en
plena vigencia el **1 de diciembre de 2026**. Da a cada persona los derechos **ARCO+** frente a la empresa que
trata sus datos: **saber** qué datos tiene y con quién los comparte (acceso, art. 5), **corregirlos**
(rectificación, art. 6), **borrarlos** (cancelación o supresión, art. 7), **oponerse** a su uso (oposición,
art. 8) y **llevárselos** a otra empresa (portabilidad, art. 9). Crea la **Agencia de Protección de Datos
Personales**, que fiscaliza y sanciona.

**Cómo afecta a una empresa.** Cada solicitud debe responderse en **30 días corridos** desde su ingreso,
prorrogables una sola vez por otros 30 (art. 11). No responder, hacerlo tarde o en forma incompleta es infracción,
y las multas se fijan en **UTM**: hasta 5.000 (leves), 10.000 (graves) y **20.000 UTM** (gravísimas), el triple
en reincidencia (art. 35). Las solicitudes llegan como texto libre y emocional: alguien tiene que leer cada una,
identificar el derecho, evaluar el riesgo y redactar una respuesta de fondo.

**Qué resuelve LegalFactorIA.**

* **Portal ciudadano sin fricción** (`/`): un solo campo de texto, sin login; la persona recibe un acuse con folio y plazo legal.
* **Expediente listo para decidir** (`/admin`): derecho identificado, urgencia Alta/Media/Baja con su porqué
  (riesgo, plazo y exposición en UTM), resumen y borrador de resolución de fondo.
* **Plazos calculados por el código**, no por la IA: vencimiento a 30 días corridos en hora de Chile y semáforo de días restantes.
* **Firma humana obligatoria**: todo nace `Pendiente de aprobación humana`; el Oficial edita si quiere y aprueba con un clic, y cada paso queda en una bitácora.
* **Si la IA falla, nada se pierde**: la solicitud entra igual con triaje manual.

Mercado inicial: 56.342 empresas medianas y grandes en Chile (SII, año comercial 2024). Caso de negocio,
competencia y precio en [`docs/ESTANDAR_SOHO.md`](docs/ESTANDAR_SOHO.md) §4 a §6.

---

## 2. Entrega SOHO (23-10-2026)

| # | Entregable | Enlace |
|:--|:--|:--|
| 1 | Prototipo funcional | <https://legal-factor-ia.vercel.app> (portal) · [`/admin`](https://legal-factor-ia.vercel.app/admin) (panel) · [`/api/estado`](https://legalfactoria-api.onrender.com/api/estado) (versión desplegada) |
| 2 | Video demo (≤ 5 min) | <https://www.youtube.com/watch?v=W9Up8VCWg7o> · respaldo: [`docs/video/LegalFactorIA_demo.mp4`](docs/video/LegalFactorIA_demo.mp4) |
| 3 | Deck (≤ 10 láminas) | [`docs/presentacion_mvp.pdf`](docs/presentacion_mvp.pdf) (10 láminas) |
| 4 | Arquitectura técnica | [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) |
| 5 | Repositorio, README y licencias | este README · [LICENSE (MIT)](LICENSE) · [§8](#8-uso-de-ia-licencias-y-equipo) |
| 6 | Declaración de uso de IA | [`docs/ESTANDAR_SOHO.md`](docs/ESTANDAR_SOHO.md) §2 (producto y desarrollo) |
| 7 | Checklist responsable | [`docs/ESTANDAR_SOHO.md`](docs/ESTANDAR_SOHO.md) §1 · [`SECURITY.md`](SECURITY.md) |
| 8 | Plan a 90 días, mercado y precio | [`docs/ESTANDAR_SOHO.md`](docs/ESTANDAR_SOHO.md) §4, §5 y §6 |

Estado y responsables de cada entregable: [`docs/entrega-final/ENTREGABLES.md`](docs/entrega-final/ENTREGABLES.md).

---

## 3. Cómo probarlo

1. **Abre el portal:** <https://legal-factor-ia.vercel.app>. La API usa el plan gratuito de Render: si estuvo
   15 min sin uso tarda hasta ~1 min en despertar (la página lo avisa y reintenta sola).
2. **Escribe una solicitud** (texto sintético de ejemplo; no uses datos reales):

   > Soy cliente de la Tienda Ficticia Siete. Quiero saber qué datos personales míos tienen, para qué los usan y
   > con quién los han compartido. Mi RUT es 11.111.111-1.

   Recibirás un acuse con folio y fecha de vencimiento. El RUT se enmascara antes de enviarse a la IA.
3. **Entra al panel del Oficial:** <https://legal-factor-ia.vercel.app/admin>. El panel requiere un token de
   Oficial: en la evaluación lo mostramos en vivo; si el jurado quiere probarlo por su cuenta, lo entregamos por
   un canal privado a solicitud. Verás tu solicitud junto a 3 casos
   semilla, con derecho, urgencia y su porqué, plazo y borrador.
4. **Revisa y aprueba:** abre el expediente, edita el borrador si quieres y presiona **Aprobar resolución**. El
   estado pasa a *Aprobada*, el acta queda inmutable y se puede copiar o descargar.

Todos los datos son sintéticos; la bandeja vive en memoria y vuelve a las 3 semillas cuando el servidor se reinicia.

| 01 · Formulario | 02 · Bandeja | 03 · Aprobación |
|:--|:--|:--|
| ![Formulario ARCO+ con un reclamo sintético escrito y el marco legal (arts. 5 a 9, 30 días corridos)](docs/capturas/captura-01-formulario.png) | ![Bandeja del Oficial con el semáforo de plazo: SOL-001 quedan 3 días en rojo, SOL-002 quedan 8 en ámbar, SOL-003 holgado](docs/capturas/captura-02-bandeja.png) | ![SOL-001 aprobada con edición del Oficial, aviso de confirmación y plazo cerrado](docs/capturas/captura-03-aprobado.png) |
| `/` · texto libre | `/admin` · plazo + urgencia con su porqué | Pendiente → Aprobada · 1 clic |

| 04 · Expediente | 05 · Acta | 06 · Triaje manual |
|:--|:--|:--|
| ![Expediente de SOL-001 con el reclamo, la bitácora en hora de Chile y el borrador editado marcado como Modificado](docs/capturas/captura-04-expediente.png) | ![Resolución aprobada de SOL-001 con la bitácora completa y los botones Copiar acta y Descargar acta-SOL-001.txt](docs/capturas/captura-05-acta.png) | ![SOL-004 sin triaje IA: derecho Por clasificar, motivo para el Oficial y editor vacío para redactar la resolución](docs/capturas/captura-06-triaje-manual.png) |
| borrador editable · "Restaurar borrador IA" | copiar o descargar `.txt` | si la IA no responde, decide el Oficial |

---

## 4. Cómo funciona

```
ciudadano (/)  ──►  FastAPI  ──►  Gemini (salida JSON validada con Pydantic)
                      │  enmascara RUT/correo/teléfono · aísla el texto como dato no confiable
                      │  calcula el plazo legal (30 días corridos, hora de Chile)
                      ▼
               Oficial (/admin, X-Admin-Token)  ──►  revisa, edita y aprueba  ──►  acta + bitácora
```

* **Frontend:** React 19 + Vite 7 + TypeScript + Tailwind 4 + shadcn/ui (Vercel).
* **Backend:** FastAPI + Pydantic V2, almacén en memoria (Render).
* **IA:** principal `gemini-3.5-flash-lite` (8 s); respaldo `gemini-3.8-flash` ante 429, 503 o timeout (20 s);
  espera máxima ~25 s y, si ambos fallan, triaje manual.
* **Seguridad:** defensa anti prompt-injection en 3 capas, minimización de PII, token del Oficial comparado en
  tiempo constante (fail-closed), límite de tasa por IP, CORS por lista blanca y cabeceras HTTP.

Detalle: diagrama, endpoints, modelos, datos y límites en [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) ·
modelo de amenazas y OWASP LLM en [`SECURITY.md`](SECURITY.md) · contrato front ↔ back en
[`docs/entrega-final/CONTRATO_API.md`](docs/entrega-final/CONTRATO_API.md).

---

## 5. Correrlo en local

**Requisitos:** Python 3.14 (verificado con 3.14.8, la de Render) · Node.js `^20.19.0` o `>=22.12.0` · una clave
gratuita de [Google AI Studio](https://aistudio.google.com/apikey).

```bash
# Backend (puerto 8000)
cd backend
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt    # versiones fijadas
cp .env.example .env               # completa GOOGLE_API_KEY y ADMIN_TOKEN
python -c "import secrets; print(secrets.token_urlsafe(24))"   # genera un ADMIN_TOKEN
uvicorn main:app --reload --port 8000

# Frontend (puerto 5173, en otra terminal, desde la raíz del repositorio)
npm install
npm run dev
```

Abre `http://localhost:5173` (portal) y `http://localhost:5173/admin` (panel). La API base es
`http://localhost:8000` (`VITE_API_URL` la cambia). Sin `ADMIN_TOKEN` la bandeja responde `503` a propósito.
Todas las variables de entorno están descritas en [`backend/.env.example`](backend/.env.example) y en
[`CONTRATO_API.md`](docs/entrega-final/CONTRATO_API.md) §5.

`python backend/demo_mentoria.py` envía los 3 reclamos semilla al modelo (**3 llamadas reales: consume cuota**).

---

## 6. Tests y despliegue

```bash
cd backend && python -m unittest test_security_and_api -v   # 97 tests, LLM simulado (sin cuota)
npm run typecheck && npm run build                          # frontend: tipos y build
scripts/probar_local.sh                                     # punta a punta en local, sin llamadas a la IA
```

Los 97 tests cubren PII, inyección, humano en el loop, plazos, bitácora, token del Oficial, CORS, límites de tasa,
presupuesto de espera, modelo de respaldo, triaje manual y contenido legal.

**Despliegue:** ambos servicios siguen la rama `main` (Render redespliega solo cuando cambia `backend/`).

* **Backend en Render** ([`render.yaml`](render.yaml)): secretos `GOOGLE_API_KEY`, `ADMIN_TOKEN` y
  `FRONTEND_ORIGIN` en el dashboard; un solo proceso (la bandeja vive en memoria); healthcheck `/health`.
  `/api/estado` muestra el `commit` y la `rama` que corren.
* **Frontend en Vercel** ([`vercel.json`](vercel.json)): build `npm run build`, salida `dist/`, `VITE_API_URL`
  con la URL de Render; todas las rutas se reescriben a `index.html` para que `/admin` abra directo.

---

## 7. Estructura del repositorio

```
├── src/                      # Frontend React 19 + TypeScript
│   ├── pages/                #   SolicitudPage (ciudadano) · DashboardPage (Oficial)
│   ├── components/           #   admin/ · public/ · shared/ · ui/ (shadcn)
│   └── lib/                  #   types.ts (contrato) · api.ts · mockData.ts
├── backend/                  # FastAPI (única carpeta con Python)
│   ├── main.py               #   endpoints · token del Oficial · CORS · límites · cabeceras
│   ├── arco_service.py       #   prompt legal · anti-inyección · PII · respaldo · almacén · semillas
│   ├── schemas.py            #   modelos Pydantic V2
│   ├── plazos.py             #   plazo legal de 30 días corridos (hora de Chile)
│   ├── demo_mentoria.py      #   demo por consola (llamadas reales)
│   ├── test_security_and_api.py  # 97 tests con el LLM simulado
│   └── .env.example          #   plantilla de variables (sin credenciales)
├── docs/
│   ├── ARQUITECTURA.md       #   flujo, endpoints, modelos, datos, dependencias y límites
│   ├── ESTANDAR_SOHO.md      #   checklist responsable · uso de IA · plan 90 días · mercado · precio
│   ├── entrega-final/        #   CONTRATO_API.md (front ↔ back) · ENTREGABLES.md
│   ├── capturas/             #   6 capturas de la app (§3)
│   ├── marca/                #   logo y franjas decorativas
│   ├── video/                #   respaldo del video demo
│   └── presentacion_mvp.pdf  #   deck final (10 láminas)
├── .agents/skills/           # skills para agentes de IA
│   ├── ley21719-arco/        #   marco legal del proyecto
│   └── interface-design/     #   skill de terceros, con su propia licencia
├── scripts/probar_local.sh   # prueba de punta a punta sin IA
├── render.yaml · vercel.json # despliegue
├── SECURITY.md               # modelo de amenazas, OWASP LLM, Ley 21.719
├── AGENTS.md                 # reglas del proyecto y marco legal para agentes de IA
└── LICENSE                   # MIT
```

---

## 8. Uso de IA, licencias y equipo

**Uso de IA.** El triaje lo genera Google Gemini vía `google-genai` con salida JSON validada por Pydantic. Toda
salida es un borrador `Pendiente de aprobación humana`; solo una persona la aprueba en `/admin`. Los textos de la
demo son 100 % sintéticos. Modelos, prompt, datos y supervisión humana en
[`docs/ESTANDAR_SOHO.md`](docs/ESTANDAR_SOHO.md) §2. El código se escribió con [apoyo de asistentes de IA](docs/ESTANDAR_SOHO.md) (§2.2),
con revisión humana de cada cambio.

**Licencias.** Este proyecto: [MIT](LICENSE). Stack (todas permisivas): FastAPI · Pydantic · Uvicorn (MIT) ·
google-genai (Apache-2.0) · React · Vite · Tailwind CSS · shadcn/ui · Radix UI · react-router-dom (MIT) · Lucide
(ISC) · tipografías Inter y UnifrakturMaguntia (SIL OFL). `.agents/skills/interface-design/` conserva la
licencia de su autor ([MIT, © 2026 Damola Akinleye](.agents/skills/interface-design/LICENSE)). Los nombres de terceros (Google Gemini) se usan solo
con fines descriptivos.

**Equipo.**

* **Francisco Carrera** — Tech Lead: backend, IA, seguridad, despliegue y frontend final.
* **Joaquín Castillo** — Product Designer: diseño UI/UX, deck y pitch.
