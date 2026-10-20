# Estándar SOHO · LegalFactorIA

> Entregable del diagnóstico intermedio: checklist de IA responsable, declaración
> de uso de IA, arquitectura y plan a 90 días (Cupcake MVP). Complementa el
> [README](../README.md) (producto) y [SECURITY.md](../SECURITY.md) (seguridad).

---

## 1. Checklist de IA Responsable

| # | Criterio | Estado | Evidencia |
|:--|:--|:--|:--|
| 1 | **Humano en el loop:** la IA nunca decide sola ni le responde al ciudadano | ✅ | `estado: "Pendiente de aprobación humana"` forzado por Pydantic (`schemas.ESTADO_HUMANO`); aprobación vía `PATCH …/estado` en `/admin` |
| 2 | **Explicabilidad de la decisión:** la prioridad viene con su por qué | ✅ | `justificacionUrgencia` end-to-end (prompt → Pydantic → API → tabla) con plazo legal (30 días corridos) y riesgo en UTM |
| 3 | **Minimización de datos personales** hacia el subprocesador de IA | ✅ | `sanitizar_pii()` enmascara RUT/correo/móvil antes del LLM; `pii_protegida` visible en el panel ([SECURITY.md §3.2](../SECURITY.md)) |
| 4 | **Datos de entrenamiento/operación:** todo el dato del sistema es sintético | ✅ | 3 semillas y demo 100 % ficticias; sin ingesta de personas reales |
| 5 | **Defensa anti prompt-injection** (entrada y salida) | ✅ | 3 capas: aislamiento delimitado, saneo, validación de salida con rechazo ([SECURITY.md §3.1](../SECURITY.md)) |
| 6 | **Disponibilidad y abuso del modelo** | ✅ | Rate limit 10 req/60 s por IP → 429 con `Retry-After` |
| 7 | **Validación estructural de la IA** (sin generación libre confiable) | ✅ | Salida estructurada JSON (`response_schema`) + Pydantic V2 + enums estrictos |
| 8 | **Sin agencia excesiva:** la IA no ejecuta acciones | ✅ | Sin herramientas, sin envíos, sin persistencia propia; solo propone texto |
| 9 | **Tests automatizados de seguridad** | ✅ | `backend/test_security_and_api.py` — 22 tests, sin cuota LLM |
| 10 | **Transparencia al ciudadano** | ✅ | Nota de minimización y de revisión humana visibles en el formulario público |
| 11 | **Secretos fuera del código** | ✅ | `.env` git-ignored; plantilla limpia en `.env.example` |
| 12 | **Identidad del oficial y auditoría inmutable** | 🔜 | Fase 31–60 días: auth por sesión + log de auditoría (ver §4) |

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
* **Backend:** FastAPI + Pydantic V2, en memoria (MVP), con healthcheck,
  rate limit, cabeceras de seguridad y CORS de desarrollo.
* **Modelo:** Gemini con prompt legal fijo; el reclamo del ciudadano viaja
  delimitado como dato no confiable y sin PII.
* **Contrato único:** `src/lib/types.ts` ↔ bloque `frontend` del backend.

---

## 4. Plan a 90 días (Cupcake MVP)

### Días 0–30 · Validar el cupcake (adquisición y confianza)

* Ejecutar 3 pilotos con empresas medianas (banco/retail/telecom) usando el
  MVP actual: 20 min → 17,1 s de triaje IA por caso (mediana de 5 llamadas reales
  con texto sintético, 20-10-2026; rango 6,4–43,5 s), con casos reales (sintéticos o des-anonimizados).
* Instrumentar la métrica norte: tiempo de triaje, tasa de aprobación humana
  sin cambios y casos por semana.
* Cerrar los pendientes del checklist: identidad del oficial (sesión simple)
  y bitácora de auditoría (quién aprobó, cuándo, qué borrador).
* Documentar lecciones de UX del oficial (¿qué campos faltan en la tabla?).

### Días 31–60 · Endurecer (confiabilidad y cumplimiento)

* **Persistencia:** PostgreSQL con SQLAlchemy; migraciones; borrado/expiración
  definidos (retención mínima por finalidad).
* **Auth:** login del Oficial de Cumplimiento (sesión/JWT), roles básico
  (oficial / admin), sin fricción ciudadana.
* **Auditoría inmutable:** tabla append-only de eventos (creación, aprobación,
  rechazo, exportación) con hash encadenado simple.
* **Observabilidad:** `/health` extendido, logs estructurados sin PII,
  alertas de rate-limit y de errores 5xx del LLM.
* **Calidad del modelo:** set de 50 casos de prueba ciega; medir acierto de
  derecho/urgencia vs. oficial senior; ajustar prompt con evidencia.

### Días 61–90 · Escalar el negocio (multi-tenant y canal)

* Multi-tenant (una instancia por empresa, datos aislados por esquema).
* Canal de ingreso alternativo: casilla de correo que alimenta el portal
  (con las mismas defensas: saneo + PII + HITL).
* Webhooks/estado para el CRM del cliente; exportación de expedientes.
* Preparar página de precios y onboarding auto-servido; primeros ingresos
  recurrentes objetivo: 2 clientes pagos.
* Evaluar certificaciones y alineaciones (p. ej. ISO 27001, SOC 2) solo si
  el pipeline de ventas lo exige.

**Hipótesis central a validar en 90 días:** un Oficial de Cumplimiento confía
en aprobar con un clic un triaje hecho por IA, y la empresa mide el ahorro en
horas-hombre legales por mes.
