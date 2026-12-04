# Estándar SOHO · LegalFactorIA

> Documento del Estándar SOHO (desafío ProductIA, octubre de 2026): checklist de IA responsable,
> declaración de uso de IA, arquitectura, plan a 90 días (Cupcake MVP), mercado y precio. Complementa el
> [README](../README.md) (producto), [SECURITY.md](../SECURITY.md) (seguridad) y
> [ARQUITECTURA.md](ARQUITECTURA.md) (detalle técnico).

---

## 1. Checklist de IA Responsable

| # | Criterio | Estado | Evidencia |
|:--|:--|:--|:--|
| 1 | **Humano en el loop:** la IA nunca decide sola ni le responde al ciudadano | ✅ | `estado: "Pendiente de aprobación humana"` forzado por Pydantic (`schemas.ESTADO_HUMANO`); aprobación vía `PATCH …/estado` en `/admin` |
| 2 | **Explicabilidad de la decisión:** la prioridad viene con su por qué | ✅ | `justificacionUrgencia` end-to-end (prompt → Pydantic → API → tabla) con plazo legal (30 días corridos) y riesgo en UTM |
| 3 | **Minimización de datos personales** hacia el subprocesador de IA | ✅ | `sanitizar_pii()` enmascara RUT/correo/móvil antes del LLM; `pii_protegida` visible en el panel ([SECURITY.md §3.2](../SECURITY.md)). Nombres, direcciones y teléfonos fijos no se enmascaran (ver fila 13) |
| 4 | **Datos de entrenamiento/operación:** todo el dato del sistema es sintético | ✅ | 3 semillas y demo 100 % ficticias; sin ingesta de personas reales |
| 5 | **Defensa anti prompt-injection** (entrada y salida) | ✅ | 3 capas: aislamiento delimitado, saneo, validación de salida con rechazo ([SECURITY.md §3.1](../SECURITY.md)) |
| 6 | **Disponibilidad y abuso del modelo** | ✅ | Rate limit 10 req/60 s por IP → 429 con `Retry-After`; modelo de respaldo (`gemini-3.8-flash`) ante 429 o 503 y triaje manual si ambos fallan; espera máxima ~25 s (tests `TestModeloDeRespaldo`, `TestPresupuestoDeEspera`) |
| 7 | **Validación estructural de la IA** (sin generación libre confiable) | ✅ | Salida estructurada JSON (`response_schema`) + Pydantic V2 + enums estrictos |
| 8 | **Sin agencia excesiva:** la IA no ejecuta acciones | ✅ | Sin herramientas, sin envíos, sin persistencia propia; solo propone texto |
| 9 | **Tests automatizados de seguridad** | ✅ | `backend/test_security_and_api.py` — 97 tests con el LLM simulado, sin cuota (23-10-2026) |
| 10 | **Transparencia al ciudadano** | ✅ | Nota de minimización y de revisión humana visibles en el formulario público |
| 11 | **Secretos fuera del código** | ✅ | `.env` git-ignored; plantilla limpia en `.env.example` |
| 12 | **Identidad del oficial y auditoría** | 🟡 Parcial | Token compartido `X-Admin-Token` (sin `ADMIN_TOKEN` configurado responde `503`) en bandeja, decisión y reset; bitácora por solicitud (recepción, PII, modelo que hizo el triaje, aprobación, rechazo y reapertura, con fecha); acta inmutable (`409` al resolver de nuevo). Tests: `TestAuthOficial`, `TestEdicionYBitacora`. Falta: usuarios nominativos y auditoría persistente con firma (§4) |
| 13 | **Privacidad frente al proveedor del modelo** | ✅ MVP · 🔜 producción | En el plan gratuito de la API de Gemini, Google usa el contenido enviado y las respuestas para mejorar sus productos, revisores humanos pueden leerlos y los términos piden no enviar información personal ([términos de la API de Gemini](https://ai.google.dev/gemini-api/terms), sección *Unpaid Services*, consultados el 20-10-2026). Por eso: (a) `sanitizar_pii()` enmascara RUT, correo y móvil antes de enviar el texto; (b) el MVP usa solo datos sintéticos. Producción con datos reales: plan de la API con términos de privacidad de pago (§4) |
| 14 | **Sesgo y variación del criterio de la IA** | 🟡 Riesgo identificado, no medido | Riesgos: la urgencia que asigna el modelo puede variar según cómo escribe el ciudadano (formalidad, ortografía, extensión), lo que no se ha medido; el sistema solo se ha probado con textos en español; el criterio también varía entre modelos (20-10-2026: ante el mismo caso de datos de salud, `gemini-3.8-flash` lo calificó como infracción gravísima y `gemini-3.5-flash-lite` como grave; tras explicitar en el prompt que el art. 34 quáter prevalece, el ligero acertó 4 de 4 el 21-10-2026, y 2 de 2 con casos de salud redactados con otro vocabulario; su justificación repetía el ejemplo del prompt, que se reemplazó por la instrucción de citar los hechos del caso —qué dato, quién lo difundió y a quién—, verificada con 1 llamada). Mitigaciones existentes: revisión humana obligatoria antes de toda resolución (`schemas.ESTADO_HUMANO`, `PATCH …/estado`); el plazo legal lo calcula el código y no depende de la redacción (`plazos.py`); la bitácora registra qué modelo respondió; cada aprobación registra `editadoPorOficial`, base de la métrica de % de borradores aprobados sin edición, visible en el panel ("Aprobadas sin edición") |
| 15 | **Accesibilidad** | 🟡 Parcial (solo lo verificable en el código, 21-10-2026) | **Estructura y etiquetas:** `index.html` declara `lang="es"`; el reclamo y el token del Oficial tienen `<Label htmlFor>`; el reclamo y el editor de la resolución enlazan su ayuda o contador con `aria-describedby`; el editor marca `aria-invalid` solo cuando hay texto fuera de 50–4.000 caracteres; la bitácora usa `<time dateTime>`. **Estado y avisos:** los avisos usan `role="status"` / `role="alert"` y el acuse `aria-live`; los botones que guardan marcan `aria-busy`; la fila expandible usa `aria-expanded` + `aria-controls`; los chips-filtro son `<button>` con `aria-pressed`. **Sin depender del color:** urgencia con color + ícono + texto y `aria-label`; el semáforo de plazo dice en texto los días restantes o "vencido". **Teclado y foco:** controles nativos (`<button>`, `<textarea>`, `<input>`); foco visible (`focus-visible`) en los componentes de `src/components/ui/` y en los chips; "Redactar resolución" lleva el foco al editor. **Pantallas chicas:** bajo 768 px las filas de la bandeja se apilan (`max-md:`) y la acción queda visible. **Pendiente de verificación:** respeto de `prefers-reduced-motion` (hay animaciones de giro en los indicadores de carga), medición de contraste y prueba con lector de pantalla. |

---

## 2. Declaración de uso de IA

### 2.1 IA dentro del producto

* **Qué hace la IA:** clasifica el derecho ARCO+ ejercido, asigna urgencia con
  justificación legal, resume el caso y redacta un **borrador** de resolución.
  Todo con **Google Gemini** (`google-genai`, salida estructurada JSON validada
  por Pydantic).
* **Modelos:** `gemini-3.5-flash-lite` (principal) y `gemini-3.8-flash` (respaldo ante
  429, 503 o 8 s sin respuesta), plan gratuito de la API de Gemini.
* **Prompts:** un único prompt de sistema versionado en el repositorio
  (`SYSTEM_PROMPT` en `backend/arco_service.py`) y el esquema de salida
  (`AnalisisIA` en `backend/schemas.py`); el reclamo viaja delimitado como dato no
  confiable. No hay ajuste fino (fine-tuning) ni entrenamiento propio.
* **Datos:** solo textos sintéticos de demostración (3 semillas y pruebas); ningún
  dataset de personas reales. RUT, correo y móvil se enmascaran antes de enviar el
  texto al modelo.
* **Qué NO hace la IA:** no responde al ciudadano, no aprueba, no rechaza, no
  envía correos, no persiste por su cuenta y no tiene acceso a sistemas de la
  empresa.
* **Quién decide:** un Oficial de Cumplimiento humano revisa el expediente en
  `/admin` y aprueba o rechaza con un clic; cada decisión queda registrada con
  su estado legal.
* **Dato procesado:** solo textos sintéticos de demostración en esta fase; la
  PII real iría enmascarada hacia el modelo (minimización) y solo el texto
  original quedaría bajo control de la empresa.
* **Sesgo y error:** el borrador puede contener errores; por eso el humano es
  obligatorio en el loop y la interfaz lo presenta como *propuesta*, nunca como
  resolución.

### 2.2 IA usada para desarrollar el proyecto

* **Claude Code (Anthropic), en la terminal:** apoyo en código de backend y frontend, tests,
  documentación, revisiones de seguridad y scripts de grabación y montaje del video demo.
* **Claude (Anthropic), en chat:** asesoría de producto y negocio, revisión del deck y del speech,
  investigación de mercado y competencia, guion del video.
* **OpenCode con modelos gratuitos:** apoyo en el rediseño del frontend (Joaquín).
* **Logo:** diseñado por Joaquín Castillo en Adobe Photoshop (`docs/marca/`). **Deck:** diseñado por Joaquín Castillo en Canva (`docs/productia/presentacion_mvp.pdf`); los textos y cifras se revisaron con apoyo de Claude.
* **Lo humano:** la voz del video es de Francisco; las decisiones de producto, legales y de
  negocio, y la revisión y aprobación de cada cambio, son del equipo. Todo cambio generado con IA
  se revisó antes de integrarse a `main`.

---

## 3. Arquitectura (resumen ejecutivo)

```
Ciudadano ──texto libre──▶ React (/, sin login) ──REST──▶ FastAPI
                                                        │ saneo + PII enmascarada
                                                        ▼
                                              Gemini (salida estructurada)
                                                        │ Pydantic + anti-inyección
                                                        ▼
Oficial de Cumplimiento ◀──tabla de expedientes── Almacén en memoria (sembrado)
        └──aprueba/rechaza──▶ PATCH /estado ──▶ estado legal registrado
```

* **Frontend:** React 19 + Vite + TypeScript + Tailwind + shadcn/ui.
  Rutas: `/` (portal ciudadano), `/admin` (bandeja del oficial).
* **Backend:** FastAPI + Pydantic V2, en memoria (MVP), con healthcheck, token
  del Oficial, rate limit, cabeceras de seguridad y CORS por lista blanca.
* **Modelo:** Gemini (`gemini-3.5-flash-lite`) con prompt legal fijo; el reclamo del
  ciudadano viaja delimitado como dato no confiable, con RUT, correo y móvil
  enmascarados. Ante un 429 o 503 responde el respaldo (`gemini-3.8-flash`); si
  ambos fallan, la solicitud entra con triaje manual.
* **Contrato único:** `src/lib/types.ts` ↔ bloque `frontend` del backend.
* **Detalle completo** (flujo Mermaid, endpoints, modelos, datos y límites):
  [ARQUITECTURA.md](ARQUITECTURA.md).

---

## 4. Plan a 90 días (Cupcake MVP)

Tres etapas: **piloto** (validar con usuarios reales), **producción** (endurecer para datos
reales) y **lanzamiento** (abrir el negocio).

* **Hipótesis del piloto:** en una empresa mediana con muchos datos de clientes, el encargado de
  datos confía en aprobar (editando o no) la resolución que propone la IA, de modo que el triaje
  repetitivo deja de ser trabajo manual y todas las solicitudes se responden dentro del plazo de
  30 días corridos. El tiempo real de revisión se mide en el piloto: el equipo no publica cifras
  de tiempo ni de ahorro antes de medirlas.
* **Dueño del problema:**
  * *Quién compra:* en empresas medianas, normalmente el dueño o gerente general (a veces
    marketing o un encargado de cumplimiento); rara vez existe un área legal o de datos.
  * *Quién usa:* el Oficial de Cumplimiento o encargado de datos, que revisa y firma.
  * *Quién se beneficia:* el titular de los datos, que recibe una respuesta de fondo a tiempo.
  * *Enfoque inicial:* medianas con muchos datos de clientes: retail, salud y financiera.
* **Métricas del piloto:** tiempo de triaje y revisión por solicitud (medido, no estimado);
  % de resoluciones aprobadas sin edición (indicador del panel); % respondidas dentro de plazo;
  % de solicitudes en triaje manual; solicitudes por semana; y si el encargado seguiría usándolo
  (entrevista al cierre).

### Días 0–30 · Piloto (validar la hipótesis con usuarios reales)

* Ejecutar 2 pilotos con empresas medianas (retail y salud) usando el
  MVP actual (latencia del triaje IA: 3,4–3,7 s (3 llamadas, 21-10-2026), medición interna con
  `gemini-3.5-flash-lite` y texto sintético; dato técnico, no se usa en el pitch), con casos reales (sintéticos o anonimizados). El ahorro por caso se mide en el
  piloto, no está medido aún.
* Instrumentar la métrica norte: tiempo de triaje, tasa de aprobación humana
  sin cambios y casos por semana.
* Documentar lecciones de UX del oficial (¿qué campos faltan en la tabla?).
  Hipótesis, dueño del problema y métricas: ver el inicio de esta sección.
* **Negocio:** landing para captar interesados (empresas medianas con muchos datos
  de clientes); incentivos de lanzamiento para los primeros clientes (período gratis
  o descuento); validar el precio hipotético de §6 en las conversaciones del piloto.
* **Técnico — hecho en el MVP (20-10-2026):** token del Oficial, bitácora por
  solicitud, acta inmutable (`409`), plazo legal calculado por código, modelo de
  respaldo y triaje manual (checklist §1, filas 6 y 12).
* **Técnico — requisito antes de cualquier piloto con datos reales:** plan de la
  API con términos de privacidad de pago; en el plan gratuito no se deben enviar
  datos personales (checklist §1, fila 13). Costo medido: **≈ US$0,0015 por
  solicitud** (1.815 tokens de entrada y 399 de salida con `gemini-3.5-flash-lite`,
  1 llamada real del 22-10-2026; precio Standard US$0,30 / US$2,50 por millón de
  tokens de entrada / salida, página oficial de precios de la API de Gemini
  consultada el 22-10-2026): ≈ US$1,5 por cada 1.000 solicitudes.

### Días 31–60 · Producción (confiabilidad y cumplimiento para datos reales)

* **Persistencia:** PostgreSQL con SQLAlchemy; migraciones; borrado/expiración
  definidos (retención mínima por finalidad). Hoy el almacén vive en memoria y
  cada reinicio vuelve a las 3 semillas.
* **Usuarios nominativos:** reemplazar el token compartido `X-Admin-Token` por
  cuentas por Oficial (sesión o JWT) y roles (oficial / admin), sin fricción
  ciudadana; la bitácora pasa a registrar quién firmó cada resolución.
* **Términos de privacidad de pago:** pasar la API de Gemini a un plan con
  términos de privacidad de pago antes de procesar datos personales reales (o
  cambiar de proveedor con condiciones equivalentes).
* **Firma del acta y auditoría persistente:** hash o firma del texto aprobado en
  el acta de resolución; bitácora append-only persistente con hash encadenado
  (hoy: bitácora en memoria e inmutabilidad del acta por `409`).
* **Flujo de prórroga (Art. 11):** registrar la prórroga única de 30 días
  corridos con su motivo y la comunicación al titular; `plazos.py` hoy calcula
  solo el plazo inicial.
* **Modelo de respaldo ligero:** reemplazar `gemini-3.8-flash` (mediana 17,1 s) por
  otro modelo ligero con cuota propia, verificado en el catálogo de la key, para
  que el respaldo alcance a responder en los ~17 s que le quedan
  ([ARQUITECTURA.md §7](ARQUITECTURA.md)).
* **Observabilidad:** `/api/estado` ya informa el commit desplegado; faltan logs estructurados sin PII,
  alertas de rate-limit, de respuestas 429 del modelo y de solicitudes en
  triaje manual.
* **Calidad del modelo:** set de 50 casos de prueba ciega; medir acierto de
  derecho/urgencia vs. oficial senior, incluidas variaciones de redacción
  (formalidad, ortografía, extensión) para medir el riesgo de la fila 14;
  ajustar prompt con evidencia.

### Días 61–90 · Lanzamiento (multi-tenant, canal y primeros clientes)

* Multi-tenant (una instancia por empresa, datos aislados por esquema).
* Canal de ingreso alternativo: casilla de correo que alimenta el portal
  (con las mismas defensas: saneo + PII + HITL).
* Webhooks/estado para el CRM del cliente; exportación de expedientes.
* Preparar página de precios y onboarding auto-servido; primeros ingresos
  recurrentes objetivo: 2 clientes pagos.
* Evaluar certificaciones y alineaciones (p. ej. ISO 27001, SOC 2) solo si
  el pipeline de ventas lo exige.
* **Negocio:** planes y precios de §6 ajustados con lo aprendido en el piloto;
  incentivos de lanzamiento (período gratis o descuento a los primeros clientes);
  alianzas a explorar para llegar a empresas medianas: Cámara de Comercio y
  BancoEstado.

**Hipótesis central a validar en 90 días:** el encargado de datos de una empresa
mediana confía en firmar (con o sin edición) la resolución que propone la IA, y la
empresa paga por responder todas las solicitudes a tiempo y con evidencia ante la
Agencia. Métricas de éxito: las del piloto (inicio de esta sección) más la
disposición a pagar el plan Empresa de §6 al cierre del piloto.

---

## 5. Mercado y competencia (preliminar · a verificar)

### 5.1 Mercado

**56.342 empresas medianas y grandes** en Chile: Mediana 38.354 + Grande 17.988 (SII, año comercial
2024, cifras preliminares; archivo "Estadísticas de Empresas por Tramo según ventas (5 tramos)").
Enfoque inicial: medianas con muchos datos de clientes (retail, salud, financiera).

### 5.2 Soluciones en el mercado (tabla del equipo)

> **Preliminar · a verificar.** Fuente: páginas comerciales de cada proveedor, consultadas el 22-10-2026.
> No usar en el pitch como dato confirmado sin revisar la fila contra la evidencia de §5.3.

| Solución | Qué ofrece según su sitio | Precio publicado |
|:--|:--|:--|
| cumple21719.cl | Plataforma gratuita; soporte e implementación aparte | Gratis |
| leyproteccion.cl | Solicitudes básicas; aprobación solo en plan superior | Gratis a 10 UF/mes + IVA y a medida |
| Confirmer360 (grupo Aurafy) | Suite ISO + Ley 21.719: RAT con IA, ARSOP con portal autenticado por RUT, plazo 30 días con alertas y semáforo, borrador de respuesta, brechas con borrador IA | Desde 1 UF/mes |
| iDataSeguro | Portal de solicitudes y alertas de vencimiento | Desde UF 1,2/mes + IVA |
| PrivacyEngine | ARCO+ para e-commerce, con límite de solicitudes | Desde 5 UF/mes |
| SmartDPO | Planes Esencial / Cumplimiento / Empresa | 5 / 18 / 40 UF/mes |
| C-ONLINE | Protección de datos con gestión ARCO/P | 10 UF/mes + IVA |


### 5.3 Criterios con evidencia (sitios públicos, 22-10-2026)

Valores: ✔ (el sitio dice que lo tiene) · parcial · "no informado en su sitio". Solo páginas públicas,
sin registro, formularios ni demos. "No informado" no significa que no lo tengan: significa que su
sitio no lo dice.

| Criterio | LegalFactorIA | Confirmer360 | iDataSeguro | cumple21719.cl | leyproteccion.cl | PrivacyEngine | SmartDPO | C-ONLINE |
|:--|:--|:--|:--|:--|:--|:--|:--|:--|
| 1. Solicitud en texto libre, sin formulario rígido ni login del titular | ✔ | no informado en su sitio ᵃ | parcial | no informado en su sitio | no informado en su sitio | no informado en su sitio | no informado en su sitio | no informado en su sitio |
| 2. Clasifica el derecho con IA | ✔ | parcial ᵇ | no informado en su sitio | no informado en su sitio | no informado en su sitio | no informado en su sitio | no informado en su sitio | no informado en su sitio |
| 3. Redacta borrador / resolución con IA | ✔ | ✔ | no informado en su sitio | no informado en su sitio | no informado en su sitio | no informado en su sitio | no informado en su sitio | no informado en su sitio |
| 4. Explica la urgencia o el riesgo del caso | ✔ | parcial | no informado en su sitio | no informado en su sitio | no informado en su sitio | no informado en su sitio | no informado en su sitio | no informado en su sitio |
| 5. Enmascara o minimiza datos personales antes de la IA | ✔ | no informado en su sitio | no informado en su sitio | no informado en su sitio | no informado en su sitio | no informado en su sitio | no informado en su sitio | no informado en su sitio |
| 6. Calcula el plazo legal con semáforo / alertas | ✔ | ✔ | ✔ | parcial | parcial | no informado en su sitio | parcial | parcial |
| 7. Exige aprobación humana y deja bitácora / acta | ✔ | parcial | parcial | parcial | parcial | parcial | parcial | parcial |
| 8. Precio y límite de solicitudes por plan | 1,5 / 3 UF/mes; hasta 20 / 100 solicitudes (hipótesis, §6) | desde 1 UF + IVA/mes; sin límite de solicitudes | UF 1,2–6,1 + IVA/mes; no cobra por solicitud | gratis; límite no informado | gratis a 10 UF + IVA/mes y a medida; límite no informado | UF 5 / 12 / 25 al mes con 50 / 200 / 1.000 solicitudes | 5 / 18 / 40 UF/mes; límite de solicitudes no informado | UF 10/mes + IVA; límite no informado |

ᵃ Su portal es "autenticado por RUT" (requiere identificarse).
ᵇ Su sitio dice que la IA "sugiere la respuesta procesal correcta según el tipo de derecho solicitado".

**Evidencias (URL + frase textual):**

- **LegalFactorIA** (repositorio): texto libre sin login en `/` (`src/pages/public/SolicitudPage.tsx`); derecho, urgencia con hechos del caso y resolución por IA (`backend/arco_service.py`, `SYSTEM_PROMPT`); enmascaramiento de RUT, correo y móvil antes de la IA (`sanitizar_pii`); plazo en hora de Chile y semáforo (`backend/plazos.py`, `PlazoBadge`); aprobación humana obligatoria, bitácora y acta (`PATCH /api/solicitudes/{id}/estado`, `src/lib/acta.ts`).
- **Confirmer360**
  - confirmer360.com/datos-personales-chile/: "Portal del Titular autenticado por RUT"; "Identifica solicitudes ARSOP atrasadas o próximas a vencer"; sobre la IA: "No reemplaza el análisis legal ni la revisión interna".
  - confirmer360.com/ley-21719/: "Alerta automática de plazo legal (30 días corridos), asignación de responsable y registro de respuesta entregada"; "IA: sugiere la respuesta procesal correcta según el tipo de derecho solicitado"; (agente Atlas) "con borrador de respuesta al titular".
  - confirmer360.com/datos-personales-chile/precios/: "bandeja de solicitudes con semáforo de plazos"; "log de auditoría inmutable"; "1 UF + IVA / mes" (Esencial, "Titulares Hasta 10.000"); "Ningún plan limita solicitudes, consentimientos, finalidades ni evidencias". (confirmer360.com/precios/ respondió 404.)
- **iDataSeguro** (idataseguro.cl, idataseguro.cl/precios): "Sin cuenta: el titular ingresa directo y sigue su caso por código"; "Plazo de respuesta calculado solo: 30 días corridos, prorrogables por otros 30 (art. 11)"; "alertas de vencimiento"; "Registro de auditoría inmutable"; IA como "Asistente de IA consultor normativo, que responde citando artículo"; "el plan ARCO+ va desde UF 1,2 hasta UF 1,7"; "No cobramos por solicitud de derechos recibida ni por titular registrado".
- **cumple21719.cl**: "Portal ARCOP Portal público. 6 derechos. Workflow con SLA de 30 días corridos (Art. 11)"; "Community Edition — 100% gratuita"; "Revisión humana" (en el módulo de decisiones automatizadas, no en el de solicitudes); "Registro inmutable" (en el gestor de consentimientos).
- **leyproteccion.cl** (aplicación web; texto de la tabla de planes del sitio): planes "General · Gratis", "Esencial · 1 UF + IVA/mes", "Integral · 4 UF + IVA/mes", "Avanzado · 10 UF + IVA/mes", "Corporativo · A medida"; Derechos ARCOPB: "Básicas (sin aprobación)" en el plan gratuito, "Operativo simple (1 nivel)", "Completo (matriz RACI)", "Avanzado (matriz RACI + DPO)", "Enterprise (auditoría completa)"; "ARCOPB — Plazos de respuesta al titular".
- **PrivacyEngine** (privacyengine.cl): "Portal ARCO público"; "nuestros agentes de IA orquestan la purga simultánea en 28 sistemas" (la IA borra datos en sistemas conectados; no se informa que clasifique ni redacte); "Cada operación queda sellada en un ledger SHA-256"; "Starter UF 5 /mes 50 solicitudes/mes", "Growth UF 12 /mes 200 solicitudes/mes", "Pro UF 25 /mes 1,000 solicitudes/mes".
- **SmartDPO** (smartdpo.cl): "Canal estructurado para que los ciudadanos ejerzan sus derechos"; "Monitoreo estricto de plazos legales"; "Auditoría Inmutable con SHA-256"; "5 UF / mes" (3 usuarios, "Hasta 5.000" titulares), "18 UF / mes", "40 UF / mes".
- **C-ONLINE** (conline.cl): "Portal público para que los titulares ejerzan sus derechos ARCO/P"; "Flujo de aprobación con plazos legales"; "Notificaciones automáticas al DPO"; "Historial y trazabilidad completa"; "Protección de Datos Personales UF 10 /mes + IVA". (c-online.cl respondió 403; se usó conline.cl, que se presenta como C-ONLINE.)

### 5.4 Posicionamiento

Las suites cubren todo un poco; LegalFactorIA resuelve a fondo el flujo de solicitudes de titulares: texto
libre → IA identifica el derecho → urgencia explicada con hechos del caso → datos enmascarados antes de la
IA → resolución redactada → firma humana obligatoria → bitácora y acta.

---

## 6. Propuesta de valor y precio (hipótesis a validar en el piloto)

**Propuesta de valor:** Convertimos cada solicitud de datos personales en una respuesta legal lista para
firmar: la IA identifica el derecho, explica la urgencia con los hechos del caso y redacta; una persona
revisa y firma, con evidencia ante la Agencia.

**Planes (hipótesis, se validan en el piloto; valores mensuales):**

| Plan | Solicitudes al mes | Precio |
|:--|:--|:--|
| Inicial | hasta 20 | 1,5 UF/mes |
| Empresa | hasta 100 | 3 UF/mes |
| Corporativo | a medida | a medida |

**Justificación:**

* **Competencia directa:** desde 1–1,2 UF/mes: Confirmer360 ("1 UF + IVA / mes", plan Esencial,
  [confirmer360.com/datos-personales-chile/precios/](https://confirmer360.com/datos-personales-chile/precios/))
  e iDataSeguro ("desde UF 1,2 mensual + IVA, referencial", [idataseguro.cl/precios](https://idataseguro.cl/precios));
  evidencia en §5.3. Nuestro precio se apoya en la diferencia de §5.4 (resolución de fondo redactada,
  datos enmascarados ante la IA y firma humana obligatoria), no en ser el más barato.
* **Costo de IA medido:** ≈ US$0,0015 por solicitud (1.815 tokens de entrada + 399 de salida con
  `gemini-3.5-flash-lite`, 1 llamada real del 22-10-2026; precios oficiales de Google, plan pagado,
  consultados el 22-10-2026): incluso 100 solicitudes al mes cuestan ≈ US$0,15.
* **Infraestructura:** ~1 UF/mes en total, repartida entre los clientes.
* **Escenario:** 50 clientes en el plan Empresa = 50 × 3 UF × 12 meses = **1.800 UF/año**.

