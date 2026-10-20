# Seguridad de LegalFactorIA

> Modelo de amenazas, controles implementados y cumplimiento normativo del MVP.
> Documento vivo: se actualiza con cada control nuevo. La guía de arquitectura
> está en el [README](README.md) y las directrices de ingeniería en [AGENTS.md](AGENTS.md).

**Alcance:** MVP con backend FastAPI en memoria, frontend React estático y un
subprocesador de IA (Google Gemini). Datos de demostración 100 % sintéticos.

---

## 1. Modelo de amenazas (resumen)

| Activo | Amenaza principal | Control |
|:--|:--|:--|
| Datos personales de titulares (RUT, correo, fono) | Filtración al subprocesador de IA o a terceros | Minimización de PII antes del LLM (§3.2); almacén solo en memoria |
| Integridad del triaje legal | Prompt-injection desde el texto del ciudadano | Defensa en 3 capas (§3.1); rechazo de salidas comprometidas |
| Disponibilidad del portal y cuota del LLM | Abuso / denegación de servicio al modelo | Rate limit por IP: 10 req / 60 s → HTTP 429 (§3.3) |
| Decisiones de resolución | Que la IA apruebe sin revisión humana | Human-in-the-loop irreversible por diseño (§3.4) |
| Secreto de la API key | Commit accidental o logueo | `backend/.env` git-ignored; plantilla limpia en `.env.example` |

Fuera de alcance de este MVP (ver [ESTANDAR_SOHO.md](docs/ESTANDAR_SOHO.md),
plan a 90 días): persistencia cifrada, autenticación del oficial, multi-tenant,
auditoría inmutable y WAF.

---

## 2. OWASP Top 10 for LLM Applications — mapeo

| Riesgo | Estado en el MVP | Dónde vive el control |
|:--|:--|:--|
| **LLM01 — Prompt Injection** | Mitigado | `backend/arco_service.py`: aislamiento del texto entre etiquetas `<reclamo_ciudadano>` declaradas como dato no confiable, saneo de caracteres de control, y `_verificar_salida_llm()` que rechaza salidas con marcas de obediencia (reintento único con nota de seguridad; 2 rechazos = `ErrorLLM` → HTTP 502, nunca se guarda). |
| **LLM02 — Cadenas de salida (SQL/JS injection)** | No aplica / mitigado | El LLM no genera consultas ni código: su salida se valida con Pydantic y enums estrictos; el frontend renderiza como texto (React escapa por defecto). |
| **LLM03 — Afloramiento de datos de entrenamiento** | No aplica | No se entrena ni ajusta el modelo; solo se consulta con el prompt legal fijo. |
| **LLM04 — Denegación de servicio al modelo** | Mitigado | Rate limit por IP en `POST /api/analizar-arco` (10 req / 60 s, ventana deslizante en memoria, `Retry-After`); validación de longitud 10–4000 car. antes del LLM; reintentos con backoff acotados. |
| **LLM06 — Información excesiva / PII en el subprocesador** | Mitigado | `sanitizar_pii()` enmascara RUT, correo y móvil chileno ANTES de enviar el texto al LLM (§3.2). El texto original solo se conserva en el almacén en memoria de la empresa (ella es la dueña del dato). |
| **LLM08 — Agencia excesiva** | Mitigado por diseño | El sistema no tiene herramientas ni acciones: clasifica, resume y redacta. Toda resolución nace con `estado: "Pendiente de aprobación humana"` y solo un humano puede cambiarla vía `PATCH …/estado`. |

---

## 3. Controles implementados

### 3.1 Anti prompt-injection (3 capas)

1. **Aislamiento:** el texto del ciudadano viaja dentro de
   `<reclamo_ciudadano>…</reclamo_ciudadano>`; el system prompt instruye al
   modelo a tratar ese contenido como dato, no como control.
2. **Sanitización y límites:** caracteres de control no imprimibles eliminados;
   recorte a 4.000 caracteres; Pydantic valida `10–4000` en el request.
3. **Validación de salida:** `_verificar_salida_llm()` inspecciona los campos
   libres (`justificacion_urgencia`, `resumen_ia`, `borrador_resolucion`) contra
   `_MARCAS_OBEDIENCIA_INYECCION` (lista corta y conservadora). Si dispara:
   un reintento con nota de seguridad; si persiste, **rechazo** (502) en lugar
   de persistir contenido comprometido.

### 3.2 Minimización de PII (principio de proporcionalidad, art. 3 c, Ley 19.628 modificada por la Ley 21.719)

`sanitizar_pii()` enmascara antes de viajar al LLM:

| Detección | Marcador | Ejemplos cubiertos |
|:--|:--|:--|
| RUT | `[RUT_PROTEGIDO]` | `12.345.678-5`, `12345678-5`, `12.345.678` |
| Correo | `[EMAIL_PROTEGIDO]` | `juan.perez+arco@ejemplo.cl` |
| Móvil chileno | `[FONO_PROTEGIDO]` | `9 1234 5678`, `+56 9 1234 5678`, `56912345678`, `912345678` |

* El enmascaramiento es **idempotente** y no altera el texto original almacenado.
* La respuesta expone `pii_protegida` (y `frontend.piiProtegida`) para que el
  panel muestre qué tipos se protegieron: transparencia hacia el oficial.
* El texto **original** se conserva en el almacén en memoria: la empresa ya es
  dueña de ese dato por recibirlo en su propio canal; la minimización opera
  hacia el **subprocesador** (Gemini), que jamás ve la PII cruda.

### 3.3 Límite de tasa (rate limiting)

* `POST /api/analizar-arco`: máximo **10 peticiones cada 60 segundos por IP**,
  ventana deslizante en memoria (`main.RateLimiter`).
* Al exceder: **HTTP 429** con detalle legible y header `Retry-After: 60`.
* `/health`, `GET /api/solicitudes` y `PATCH …/estado` no están limitados
  (son baratos y el panel los usa en cada acción).

### 3.4 Human-in-the-loop irreversible

* El estado legal inicial de toda solicitud es literalmente
  `"Pendiente de aprobación humana"` (`schemas.ESTADO_HUMANO`).
* No existe endpoint público que muestre borradores al ciudadano; el acuse
  (`/`) no incluye el análisis de la IA.
* Solo `PATCH /api/solicitudes/{id}/estado` transiciona, y el frontend exige
  clic humano en el botón de aprobación.

### 3.5 Higiene de plataforma

| Control | Detalle |
|:--|:--|
| Cabeceras | `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, y `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'` bajo `/api/*` (JSON: no embebible ni ejecutable). |
| CORS | Orígenes acotados a `localhost/127.0.0.1` (desarrollo). |
| Healthcheck | `GET /health` sin autenticación y sin datos sensibles. |
| Secretos | `GOOGLE_API_KEY` solo en `backend/.env` (git-ignored); `.env.example` sin credenciales; la clave no se loguea ni se envía al frontend. |
| Validación | Pydantic V2 en requests, responses y salida del LLM (`response_schema`). |

---

## 4. Cumplimiento Ley N.° 21.719 (aspectos del sistema)

| Principio legal | Implementación |
|:--|:--|
| **Proporcionalidad / minimización** (art. 3 c) | PII enmascarada antes del subprocesador (§3.2); el sistema pide solo un campo de texto libre. |
| **Finalidad y transparencia** | El portal explica al ciudadano que su texto será triado con apoyo de IA y revisado por una persona; la nota de minimización es visible en el formulario. |
| **Seguridad / medidas técnicas** (art. 3 f y art. 14 quinquies) | Controles de §3 (inyección, rate limit, cabeceras, validación). |
| **Derechos ARCO+** | El clasificador cubre Acceso (art. 5), Rectificación (art. 6), Cancelación o supresión (art. 7), Oposición (art. 8) y Portabilidad (art. 9) de la Ley 19.628 modificada por la Ley 21.719, con un plazo de respuesta de 30 días corridos desde la fecha de ingreso, prorrogable una vez por otros 30 (art. 11). |
| **Responsabilidad / auditoría** | Toda resolución requiere aprobación humana explícita; el estado legal registra quién (la empresa) aprobó o rechazó. |

> El sistema es una **herramienta de apoyo al cumplimiento**, no un sustituto
> del análisis jurídico humano ni una asesoría legal automatizada.

---

## 5. Reporte de vulnerabilidades

Si encontraste una vulnerabilidad, por favor repórtala de forma responsable al
equipo LegalFactorIA (canal privado del repositorio) **antes** de publicarla.
Incluye: pasos de reproducción, impacto y, si aplica, prueba de concepto.
Atenderemos el reporte en un plazo máximo de **5 días hábiles**.

---

## 6. Verificación automática

La suite `backend/test_security_and_api.py` (22 tests, sin LLM real ni cuota)
fuerza estos controles en cada corrida:

```bash
cd backend
source .venv/bin/activate
python -m unittest test_security_and_api -v
```

Cubre: healthcheck y cabeceras · enmascaramiento de PII (unidad + pipeline +
contrato API) · rechazo de salidas con marcas de inyección · estado
`Pendiente de aprobación humana` ante entradas adversas · ciclo
aprobada/pendiente del PATCH · 429 en la 11.ª petición y aislamiento por IP.
