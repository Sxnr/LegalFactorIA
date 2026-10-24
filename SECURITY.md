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
| Panel del Oficial | Acceso no autorizado | `X-Admin-Token` comparado con `secrets.compare_digest`; fail-closed (`503` sin `ADMIN_TOKEN`); el token vive solo en `sessionStorage` y nunca en una variable `VITE_*` |
| Secreto de la API key | Commit accidental o logueo | `backend/.env` git-ignored; plantilla limpia en `.env.example` |

Fuera de alcance de este MVP (ver [ESTANDAR_SOHO.md](docs/ESTANDAR_SOHO.md),
plan a 90 días): persistencia cifrada, usuarios nominativos (hoy token compartido),
multi-tenant, auditoría persistente con firma (hoy acta inmutable por `409` y bitácora
en memoria) y WAF.

---

## 2. OWASP Top 10 for LLM Applications — mapeo

Mapeo según el OWASP Top 10 for LLM Applications **v1.1 (2023)**.

| Riesgo | Estado en el MVP | Dónde vive el control |
|:--|:--|:--|
| **LLM01 — Prompt Injection** | Mitigado | `backend/arco_service.py`: aislamiento del texto entre etiquetas `<reclamo_ciudadano>` declaradas como dato no confiable, saneo de caracteres de control, y `_verificar_salida_llm()` que rechaza salidas con marcas de obediencia (reintento único con nota de seguridad). Si se rechaza dos veces, la solicitud entra con **triaje manual** (`200`, pendiente, sin borrador IA) y el contenido comprometido no se guarda (`main.py`, `analizar_arco`). |
| **LLM02 — Cadenas de salida (SQL/JS injection)** | No aplica / mitigado | El LLM no genera consultas ni código: su salida se valida con Pydantic y enums estrictos; el frontend renderiza como texto (React escapa por defecto). |
| **LLM03 — Afloramiento de datos de entrenamiento** | No aplica | No se entrena ni ajusta el modelo; solo se consulta con el prompt legal fijo. |
| **LLM04 — Denegación de servicio al modelo** | Mitigado | Rate limit por IP en `POST /api/analizar-arco` (10 req / 60 s, ventana deslizante en memoria, `Retry-After`); validación de longitud 10–4000 car. antes del LLM; presupuesto de espera de ~25 s (principal 8 s, respaldo 20 s) y, si se agota, triaje manual (§3.6). |
| **LLM06 — Información excesiva / PII en el subprocesador** | Mitigado | `sanitizar_pii()` enmascara RUT, correo y móvil chileno ANTES de enviar el texto al LLM (§3.2). El texto original solo se conserva en el almacén en memoria de la empresa (ella es la dueña del dato). |
| **LLM08 — Agencia excesiva** | Mitigado por diseño | El sistema no tiene herramientas ni acciones: clasifica, resume y redacta. Toda resolución nace con `estado: "Pendiente de aprobación humana"` y solo un humano puede cambiarla vía `PATCH …/estado`. |
| **LLM09 — Sobreconfianza** | Mitigado por diseño | Humano en el loop obligatorio: el Oficial revisa, edita y aprueba cada resolución. El plazo legal y los artículos los calcula el código (`backend/plazos.py`), nunca el modelo. |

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
   un reintento con nota de seguridad; si persiste, la salida se **descarta** y la
   solicitud entra con triaje manual (`200`, pendiente, sin borrador IA): el
   contenido comprometido nunca se guarda.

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
* `POST /api/demo/reset`: limitador propio, **3 cada 60 segundos por IP**,
  separado del anterior (`main.limitador_reset`).
* `/health`, `/api/estado`, `GET /api/solicitudes` y `PATCH …/estado` no están
  limitados (son baratos y el panel los usa en cada acción); `GET /api/solicitudes`
  y `PATCH …/estado` exigen `X-Admin-Token`.

### 3.4 Human-in-the-loop irreversible

* El estado legal inicial de toda solicitud es literalmente
  `"Pendiente de aprobación humana"` (`schemas.ESTADO_HUMANO`).
* No existe endpoint público que muestre borradores al ciudadano; el acuse
  (`/`) no incluye el análisis de la IA.
* Solo `PATCH /api/solicitudes/{id}/estado` transiciona; exige `X-Admin-Token`
  y el frontend exige clic humano en el botón de aprobación.

### 3.5 Higiene de plataforma

| Control | Detalle |
|:--|:--|
| Cabeceras | `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, y `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'` bajo `/api/*` (JSON: no embebible ni ejecutable). |
| CORS | Lista blanca `FRONTEND_ORIGIN`; en desarrollo se suman los orígenes de Vite en localhost, en producción no. Sin credenciales; métodos `GET`/`POST`/`PATCH` y headers `Content-Type`/`X-Admin-Token`. |
| Healthcheck | `GET /health` y `GET /api/estado` (versión desplegada: `commit` y `rama`) sin autenticación y sin datos sensibles. |
| Secretos | `GOOGLE_API_KEY` solo en `backend/.env` (git-ignored); `.env.example` sin credenciales; la clave no se loguea ni se envía al frontend. |
| Validación | Pydantic V2 en requests, responses y salida del LLM (`response_schema`). |

### 3.6 Disponibilidad del LLM con cuota gratuita

El proyecto usa el plan gratuito de la API de Gemini y su cuota es escasa: en una medición del 20-10-2026,
6 de 16 llamadas recibieron `429 RESOURCE_EXHAUSTED` y una `503 UNAVAILABLE`. Mitigación:

1. **Modelo de respaldo.** Si el modelo principal (`GOOGLE_GENAI_MODEL`, `gemini-3.5-flash-lite`) responde 429
   (sin cuota) o 503 (sobrecarga), o no responde en 8 s, la API reintenta **de inmediato** con `GOOGLE_GENAI_MODEL_FALLBACK`
   (`gemini-3.8-flash`, razonamiento `low`), que tiene cuota propia. La bitácora registra qué modelo hizo el triaje.
   Medición del 21-10-2026 del principal: 8 de 8 llamadas correctas (clasificación, "30 días corridos", multas en
   UTM y, en el caso de datos de salud cedidos sin consentimiento, prioridad Alta e infracción gravísima por el
   art. 34 quáter). La medición técnica de latencia está en [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) §7.
2. **Triaje manual garantizado.** Si ambos modelos fallan o se agota el presupuesto de ~25 s, la solicitud entra
   igual: `pendiente`, marcada `triajeManual`, para que el Oficial la clasifique y redacte la resolución. Ninguna
   solicitud se pierde y el ciudadano nunca recibe un 5xx.
3. **Keys separadas para desarrollo y demo.** El desarrollo y los tests no consumen la cuota de la demo: los tests
   usan el LLM simulado y no se hacen llamadas reales fuera de la demo. La cuota de la API de Gemini se aplica por
   **proyecto** de Google, no por key: la key de la demo debe pertenecer a un proyecto distinto del de desarrollo.

Riesgo residual: si ambos modelos se quedan sin cuota durante la demo, las solicitudes entran en triaje manual
(el flujo funciona, pero sin borrador de la IA).

### 3.7 Despliegue (Render + Vercel)

* **Un solo proceso.** La API corre sin `--workers`: la bandeja y los limitadores viven en memoria.
* **IP real detrás del proxy.** uvicorn arranca con `--proxy-headers --forwarded-allow-ips="*"` porque el proxy de
  Render no es `127.0.0.1`; sin eso, todas las peticiones traerían la IP del proxy y el límite de tasa sería global.
  **Riesgo residual:** con `"*"`, uvicorn toma la primera IP de `X-Forwarded-For`, que un cliente puede falsificar
  para obtener un cupo nuevo en cada petición (verificado en local: dos valores distintos de `X-Forwarded-For`
  reciben cupos independientes). El límite frena el abuso casual, no a un atacante decidido; la mitigación de fondo
  (límite en el borde de la red) queda en el plan a 90 días.
* **Secretos.** `GOOGLE_API_KEY`, `ADMIN_TOKEN` y `FRONTEND_ORIGIN` se cargan en el dashboard de Render
  (`sync: false` en `render.yaml`), nunca en el repositorio.
* **CORS en producción.** `ENTORNO=produccion` deja solo los orígenes de `FRONTEND_ORIGIN` (la URL de Vercel).

---

## 4. Cumplimiento Ley N.° 21.719 (aspectos del sistema)

| Principio legal | Implementación |
|:--|:--|
| **Proporcionalidad / minimización** (art. 3 c) | PII enmascarada antes del subprocesador (§3.2); el sistema pide solo un campo de texto libre. |
| **Finalidad y transparencia** | El portal explica al ciudadano que su texto será triado con apoyo de IA y revisado por una persona; la nota de minimización es visible en el formulario. |
| **Seguridad / medidas técnicas** (art. 3 f y art. 14 quinquies) | Controles de §3 (inyección, rate limit, cabeceras, validación). |
| **Derechos ARCO+** | El clasificador cubre Acceso (art. 5), Rectificación (art. 6), Cancelación o supresión (art. 7), Oposición (art. 8) y Portabilidad (art. 9) de la Ley 19.628 modificada por la Ley 21.719, con un plazo de respuesta de 30 días corridos desde la fecha de ingreso, prorrogable una vez por otros 30 (art. 11). |
| **Responsabilidad / auditoría** | Toda resolución requiere aprobación humana explícita. Cada solicitud lleva una bitácora con fecha y hora de cada paso, el modelo que hizo el triaje, la aprobación o el rechazo y si el Oficial editó el borrador; el acta aprobada es inmutable (resolver de nuevo responde `409`). |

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

La suite `backend/test_security_and_api.py` (97 tests, sin LLM real ni cuota)
fuerza estos controles en cada corrida:

```bash
cd backend
source .venv/bin/activate
python -m unittest test_security_and_api -v
```

Cubre: PII, inyección, humano en el loop, plazos, bitácora, token del Oficial,
CORS, límites de tasa, presupuesto de espera, modelo de respaldo, triaje manual
y contenido legal.
