# Estándar SOHO · LegalFactorIA

> Entregable del Estándar SOHO, actualizado el 20-10-2026 para la entrega final: checklist de IA
> responsable, declaración de uso de IA, arquitectura y plan a 90 días (Cupcake MVP). Complementa el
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
| 9 | **Tests automatizados de seguridad** | ✅ | `backend/test_security_and_api.py` — 81 tests con el LLM simulado, sin cuota (21-10-2026) |
| 10 | **Transparencia al ciudadano** | ✅ | Nota de minimización y de revisión humana visibles en el formulario público |
| 11 | **Secretos fuera del código** | ✅ | `.env` git-ignored; plantilla limpia en `.env.example` |
| 12 | **Identidad del oficial y auditoría** | 🟡 Parcial | Token compartido `X-Admin-Token` (sin `ADMIN_TOKEN` configurado responde `503`) en bandeja, decisión y reset; bitácora por solicitud (recepción, PII, modelo que hizo el triaje, aprobación, rechazo y reapertura, con fecha); acta inmutable (`409` al resolver de nuevo). Tests: `TestAuthOficial`, `TestEdicionYBitacora`. Falta: usuarios nominativos y auditoría persistente con firma (§4) |
| 13 | **Privacidad frente al proveedor del modelo** | ✅ MVP · 🔜 producción | En el plan gratuito de la API de Gemini, Google usa el contenido enviado y las respuestas para mejorar sus productos, revisores humanos pueden leerlos y los términos piden no enviar información personal ([términos de la API de Gemini](https://ai.google.dev/gemini-api/terms), sección *Unpaid Services*, consultados el 20-10-2026). Por eso: (a) `sanitizar_pii()` enmascara RUT, correo y móvil antes de enviar el texto; (b) el MVP usa solo datos sintéticos. Producción con datos reales: plan de la API con términos de privacidad de pago (§4) |
| 14 | **Sesgo y variación del criterio de la IA** | 🟡 Riesgo identificado, no medido | Riesgos: la urgencia que asigna el modelo puede variar según cómo escribe el ciudadano (formalidad, ortografía, extensión), lo que no se ha medido; el sistema solo se ha probado con textos en español; el criterio también varía entre modelos (20-10-2026: ante el mismo caso de datos de salud, `gemini-3.8-flash` lo calificó como infracción gravísima y `gemini-3.5-flash-lite` como grave; tras explicitar en el prompt que el art. 34 quáter prevalece, el ligero acertó 4 de 4 el 21-10-2026, y 2 de 2 con casos de salud redactados con otro vocabulario, ; su justificación repetía el ejemplo del prompt, que se reemplazó por la instrucción de citar los hechos del caso —qué dato, quién lo difundió y a quién—, verificada con 1 llamada). Mitigaciones existentes: revisión humana obligatoria antes de toda resolución (`schemas.ESTADO_HUMANO`, `PATCH …/estado`); el plazo legal lo calcula el código y no depende de la redacción (`plazos.py`); la bitácora registra qué modelo respondió; cada aprobación registra `editadoPorOficial`, base de la métrica de % de borradores aprobados sin edición, visible en el panel ("Aprobadas sin edición") |
| 15 | **Accesibilidad** | 🟡 Parcial (solo lo verificable en el código, 21-10-2026) | **Estructura y etiquetas:** `index.html` declara `lang="es"`; el reclamo y el token del Oficial tienen `<Label htmlFor>`; el reclamo y el editor de la resolución enlazan su ayuda o contador con `aria-describedby`; el editor marca `aria-invalid` solo cuando hay texto fuera de 50–4.000 caracteres; la bitácora usa `<time dateTime>`. **Estado y avisos:** los avisos usan `role="status"` / `role="alert"` y el acuse `aria-live`; los botones que guardan marcan `aria-busy`; la fila expandible usa `aria-expanded` + `aria-controls`; los chips-filtro son `<button>` con `aria-pressed`. **Sin depender del color:** urgencia con color + ícono + texto y `aria-label`; el semáforo de plazo dice en texto los días restantes o "vencido". **Teclado y foco:** controles nativos (`<button>`, `<textarea>`, `<input>`); foco visible (`focus-visible`) en los componentes de `src/components/ui/` y en los chips; "Redactar resolución" lleva el foco al editor. **Pantallas chicas:** bajo 768 px las filas de la bandeja se apilan (`max-md:`) y la acción queda visible. **Pendiente:** respeto de `prefers-reduced-motion` (hay animaciones de giro en los indicadores de carga), medición de contraste y prueba con lector de pantalla. |

---

## 2. Declaración de uso de IA

* **Qué hace la IA:** clasifica el derecho ARCO+ ejercido, asigna urgencia con
  justificación legal, resume el caso y redacta un **borrador** de resolución.
  Todo con **Google Gemini** (`google-genai`, salida estructurada JSON validada
  por Pydantic).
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

### Días 0–30 · Piloto (validar la hipótesis con usuarios reales)

* Ejecutar 3 pilotos con empresas medianas (banco/retail/telecom) usando el
  MVP actual (triaje IA en ~4 s por caso, medición interna: 3 llamadas reales a
  `gemini-3.5-flash-lite` con texto sintético, 21-10-2026, 3,4–3,7 s), con casos reales (sintéticos o des-anonimizados).
  Hipótesis a validar: que el triaje manual estimado en ~20 min por caso baje a la
  revisión humana del borrador; el ahorro por caso se mide en el piloto, no está medido aún.
* Instrumentar la métrica norte: tiempo de triaje, tasa de aprobación humana
  sin cambios y casos por semana.
* Documentar lecciones de UX del oficial (¿qué campos faltan en la tabla?).
  <!-- Joaquín: completar (piloto, métricas, dueño del problema) -->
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
  <!-- Joaquín: completar (negocio: precios, clientes, certificaciones) -->

**Hipótesis central a validar en 90 días:** un Oficial de Cumplimiento confía
en aprobar con un clic un triaje hecho por IA, y la empresa mide el ahorro en
horas-hombre legales por mes.
<!-- Joaquín: completar (hipótesis, métricas de éxito y dueño del problema) -->

---

## 5. Competencia (preliminar · a verificar)

> **A verificar:** tabla preliminar del equipo, aún sin contrastar con fuentes. No usar en el
> pitch como dato confirmado hasta revisar cada fila (sitio oficial del producto, fecha de consulta).

<!-- Pegar aquí la tabla preliminar de competencia (pendiente: no llegó en el mensaje). -->
