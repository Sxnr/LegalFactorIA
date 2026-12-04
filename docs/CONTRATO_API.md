# Contrato API · LegalFactorIA

Fuente de verdad entre el backend (FastAPI) y el frontend (React): qué campos viajan, qué responde cada
endpoint y qué variables de entorno existen. **Solo cambios aditivos:** si la forma de un dato cambia, se
edita aquí primero (commit `contrato: ...`). El espejo en TypeScript está en `src/lib/types.ts`.

## 1. Campos nuevos en `VistaFrontend` (bloque `frontend` de cada respuesta)
Todos opcionales para retrocompatibilidad. `createdAt` (existente) es la fecha de recepción.

```ts
export interface PlazoLegal {
  diasCorridos: number;      // 30
  articulo: string;          // "Art. 7 Ley 19.628 (mod. Ley 21.719)" según tipoDerecho; en triaje manual, el del plazo (Art. 11)
  articuloPlazo: string;     // "Art. 11 Ley 19.628 (mod. Ley 21.719)"
  venceEl: string;           // 23:59:59 del día 30 con offset de Chile, ej. "2026-10-23T23:59:59-03:00"
  diasRestantes: number;     // último día − hoy, ambos en America/Santiago; recalculado en cada GET; negativo si venció
  prorrogableDias: number;   // 30
}

export type EventoBitacoraTipo =
  | 'recibida' | 'pii_enmascarada' | 'triaje_ia' | 'triaje_manual' | 'aprobada' | 'rechazada' | 'reabierta';

export interface EventoBitacora {
  evento: EventoBitacoraTipo;
  en: string;                // ISO UTC
  detalle?: string | null;   // p. ej. "RUT · EMAIL", "gemini-3.5-flash-lite", "Editada por Oficial"; null si no aplica (p. ej. "recibida")
                             // triaje_ia con respaldo: "gemini-3.8-flash (respaldo: gemini-3.5-flash-lite no disponible)"
}

// Campos nuevos del bloque frontend:
resueltoEn?: string | null;          // firma humana; null si pendiente
borradorOriginalIA?: string | null;  // borrador tal cual lo generó la IA (inmutable); null en triaje manual
editadoPorOficial?: boolean | null;  // null si pendiente
plazo?: PlazoLegal;
bitacora?: EventoBitacora[];         // orden cronológico
triajeManual?: boolean;              // true si el LLM no respondió: la solicitud espera triaje del Oficial (§6)
motivoTriajeManual?: string | null;  // tipo de error y código HTTP, ej. "ServerError HTTP 503 UNAVAILABLE"
```

- `tipoDerecho` (y `tipo_derecho` en la raíz) es `null` **solo** cuando `triajeManual` es `true`. En ese caso
  `plazo.articulo` repite el artículo del plazo (Art. 11), porque aún no hay derecho clasificado.

- `borradorResolucion` (existente) = borrador **vigente/final**. El campo raíz `borrador_resolucion` se mantiene sincronizado.
- Mapeo de artículos (`tipoDerecho` → `plazo.articulo`): acceso → Art. 5 · rectificacion → Art. 6 ·
  cancelacion → Art. 7 · oposicion → Art. 8 · portabilidad → Art. 9.

### Cálculo del plazo (America/Santiago, nunca UTC)
1. Fecha de ingreso = `createdAt` convertido a `America/Santiago`, solo la fecha.
2. Último día = fecha de ingreso + 30 días corridos. `venceEl` = ese día a las 23:59:59 hora de Chile.
3. `diasRestantes` = último día − fecha de hoy en `America/Santiago`.
   Ejemplo: `createdAt 2026-10-01T02:30:00Z` es el 30-09 a las 23:30 en Chile → vence el 30-10; el 20-10 quedan **10**
   (con fechas UTC saldrían 11).
4. Backend: `zoneinfo.ZoneInfo("America/Santiago")` + `tzdata` en `backend/requirements.txt`.
5. `diasRestantes` y `venceEl` son valores **autoritativos** del backend: se recalculan en cada respuesta.

## 2. `PATCH /api/solicitudes/{id}/estado`
```json
{ "estado": "aprobada", "borrador_resolucion": "texto final editado por el Oficial (opcional)" }
```
| Caso | Respuesta |
|---|---|
| `pendiente` → `aprobada` sin `borrador_resolucion` | 200 · se aprueba el borrador **vigente**; `editadoPorOficial` = vigente ≠ `borradorOriginalIA` (`false` si nunca se editó) |
| `pendiente` → `aprobada` con `borrador_resolucion` | 200 · ese texto pasa a vigente; `editadoPorOficial` = texto ≠ `borradorOriginalIA`; `borradorOriginalIA` intacto |
| `pendiente` → `rechazada` | 200 · `editadoPorOficial: false` |
| `borrador_resolucion` con estado ≠ `aprobada`, o fuera de 50–4.000 caracteres | 422 |
| `pendiente` → `aprobada` de una solicitud con `triajeManual: true`, sin `borrador_resolucion` o con el texto fijo | **422** (el Oficial debe redactar la resolución) |
| `aprobada`/`rechazada` → `aprobada`/`rechazada` | **409** (acta inmutable) |
| `aprobada`/`rechazada` → `pendiente` | 200 · evento `reabierta`; `resueltoEn` y `editadoPorOficial` → `null`; **conserva el último borrador vigente** (editado o no); `borradorOriginalIA` intacto |
| id inexistente | 404 |

Respuesta: la `RespuestaAnalisis` completa (como hoy). Comparaciones de borrador con `.strip()` en ambos lados.
Reabrir **no** descarta la edición del Oficial; el texto de la IA sigue siempre disponible en `borradorOriginalIA`.

## 3. Autenticación del Oficial
- Header `X-Admin-Token: <token>` en `GET /api/solicitudes`, `PATCH /api/solicitudes/{id}/estado`, `POST /api/demo/reset`.
- `401` token ausente o incorrecto · `503` backend sin `ADMIN_TOKEN` configurado (fail-closed).
- `ADMIN_TOKEN` y `DEMO_MODE` se leen con `os.getenv` **en cada request**, nunca al importar el módulo.
- Públicos: `POST /api/analizar-arco`, `GET /health`.
- `ADMIN_TOKEN` es un secreto del backend: no existe una variable `VITE_*` con su valor (todo `VITE_*` queda
  visible en el bundle público).
- `401`/`503` significan falta de autorización o de configuración del backend, no que el backend esté caído.
- El `503` del backend siempre trae JSON con `detail`. Un `503` sin ese JSON (p. ej. el proxy de Render mientras
  el servicio despierta), igual que `502`/`504` o la falta de respuesta, significa "servidor no listo": el frontend
  reintenta y no lo muestra como falta de `ADMIN_TOKEN`.
- Frontend: el token lo ingresa el Oficial en la pantalla de acceso de `/admin` y vive solo en `sessionStorage`
  (clave `admin_token`, pestaña actual); viaja exclusivamente en el header `X-Admin-Token`. Un `401` limpia el
  `sessionStorage` y vuelve a mostrar la pantalla de acceso; `401` y `503` bloquean por completo el fallback a
  mocks (la bandeja queda vacía con un mensaje claro, nunca datos de demostración).

## 4. `POST /api/demo/reset`
- Vacía el almacén, reinicia el contador y re-siembra SOL-001..003 `pendiente` → `{ "ok": true, "solicitudes": 3 }`.
- Orden de validación: `DEMO_MODE` ≠ `true` → **404** · token → **401/503** · cupo → **429** (con `Retry-After`).
- **Limitador propio** `limitador_reset` (3 cada 60 s por IP), **separado** del `limitador` de `POST /api/analizar-arco`:
  reiniciar la demo no consume el cupo del formulario ciudadano ni al revés.
- Semillas con `createdAt` escalonados: SOL-001 hace 27 días (quedan 3), SOL-002 hace 22 (quedan 8), SOL-003 hace 2.

## 4 bis. `GET /health` y `GET /api/estado` (públicos)
Misma respuesta en ambos: `{ "estado": "ok", "servicio": "legalfactoria-api", "version": "0.1.0", "commit": "dbc7fc1" | null, "rama": "main" | null }`.
- `commit` (7 caracteres) y `rama` salen de `RENDER_GIT_COMMIT` / `RENDER_GIT_BRANCH`, que Render define en cada despliegue;
  `null` en local. Sirven para verificar qué versión corre en producción sin gastar cuota.
- `GET /api/estado` es el que usa el frontend para despertar y comprobar el servidor: algunos bloqueadores de anuncios
  (Brave) bloquean las URL que terminan en `/health`. `/health` se mantiene para sondeos de infraestructura.

## 5. Variables de entorno
| Variable | Dónde | Default | Se lee | Uso |
|---|---|---|---|---|
| `GOOGLE_API_KEY` / `GEMINI_API_KEY` | backend | — | en cada llamada al LLM | existente |
| `GOOGLE_GENAI_MODEL` | backend | `gemini-3.5-flash-lite` | al importar | existente; verificar con `/verificar-modelo` |
| `GEMINI_THINKING_LEVEL` | backend | sin definir (cada modelo usa el nivel medido para él; `gemini-3.8-flash`: `low`) | en cada llamada al LLM | opcional: reemplaza el razonamiento del modelo principal: `minimal`, `low`, `medium`, `high` o `modelo` |
| `GOOGLE_GENAI_MODEL_FALLBACK` | backend | `gemini-3.8-flash` | en cada llamada al LLM | modelo de respaldo si el principal responde 429 o 503; `ninguno` lo desactiva |
| `FRONTEND_ORIGIN` | backend | vacío (en desarrollo se suman los de Vite en localhost) | al arrancar | existente; orígenes CORS separados por coma; en producción, vacío = ningún navegador puede llamar a la API |
| `ADMIN_TOKEN` | backend | vacío → 503 | **en cada request** | token del Oficial |
| `DEMO_MODE` | backend | `false` | **en cada request** | habilita `/api/demo/reset` |
| `ENTORNO` | backend | `desarrollo` | al arrancar | `produccion` desactiva el regex CORS de localhost |
| `VITE_API_URL` | front | `http://localhost:8000` | en el build | existente; cambiarla exige redeploy |
| `VITE_DEMO_MODE` | front | sin definir | en el build | `true` muestra "Reiniciar demo" en `/admin`; se oculta si `POST /api/demo/reset` responde `404` |

Deploy (detalle en [`ARQUITECTURA.md`](ARQUITECTURA.md) y [`render.yaml`](../render.yaml)): Render arranca con
`uvicorn main:app --host 0.0.0.0 --port $PORT --proxy-headers --forwarded-allow-ips="*"` en **un solo proceso**,
y Vercel usa `vercel.json` con rewrite de todas las rutas a `/index.html`.

## 6. Triaje manual (el LLM no responde)
`POST /api/analizar-arco` **nunca** responde 500/502/503 por una falla de Gemini (caída, cuota 429, timeout,
API key ausente, JSON inválido o salida rechazada por posible inyección). Responde **200** y registra la solicitud.

> **Único cambio de tipo en un campo existente:** `tipoDerecho` (y su espejo `tipo_derecho` en la raíz)
> pasa de `string` a `string | null`, y es `null` **solo** cuando `triajeManual` es `true`. Ningún otro
> campo existente cambió de tipo ni se volvió nullable; los campos nuevos (§1) son todos opcionales.

| Campo | Valor |
|---|---|
| `estado` / `frontend.estado` | `"Pendiente de aprobación humana"` / `pendiente` |
| `triaje_manual` / `frontend.triajeManual` | `true` |
| `tipo_derecho` / `frontend.tipoDerecho` | `null` (sin clasificar) |
| `urgencia` / `frontend.urgencia` | `Alta` / `alta`: precaución hasta la revisión humana |
| `justificacion_urgencia`, `resumen_ia`, `borrador_resolucion` | textos fijos que explican que no hubo triaje automático |
| `motivo_triaje_manual` / `frontend.motivoTriajeManual` | tipo de error y código HTTP; nunca el mensaje del proveedor ni datos del ciudadano |
| `pii_protegida` / `frontend.piiProtegida` | tipos de PII detectados en el texto |
| `frontend.borradorOriginalIA` | `null`: no hubo borrador de la IA; para aprobar hay que redactar la resolución (§2) |
| `frontend.bitacora` | `recibida` → `pii_enmascarada` (si aplica) → `triaje_manual` con el motivo |

**Tiempo máximo de espera del ciudadano: ~25 s.** Una llamada al modelo más, a lo sumo, un reintento, cada una
con tiempo límite (principal 8 s, respaldo 20 s): tras un 504 se reintenta el mismo modelo a los 2 s; tras un
**429 (cuota agotada), un 503 (sobrecarga) o 8 s sin respuesta del principal se pasa de inmediato al modelo de
respaldo** (`GOOGLE_GENAI_MODEL_FALLBACK`). Si no alcanza o ambos fallan, la
solicitud entra con triaje manual; en ese caso `motivoTriajeManual` nombra ambos modelos, por ejemplo
`gemini-3.5-flash-lite: ClientError HTTP 429 RESOURCE_EXHAUSTED; respaldo gemini-3.8-flash: ClientError HTTP 429 RESOURCE_EXHAUSTED`.
Los reintentos quedan en el log del backend, por ejemplo
`[llm] intento 1/2 falló: ClientError HTTP 429 RESOURCE_EXHAUSTED; reintento inmediato con gemini-3.8-flash (respaldo)`.

## 7. Ejemplo (sintético) del bloque `frontend`
```json
{
  "id": "SOL-001",
  "tipoDerecho": "acceso",
  "urgencia": "alta",
  "estado": "aprobada",
  "createdAt": "2026-09-23T13:05:00Z",
  "resueltoEn": "2026-10-20T15:42:10Z",
  "borradorResolucion": "Texto final editado…",
  "borradorOriginalIA": "Texto original de la IA…",
  "editadoPorOficial": true,
  "plazo": {
    "diasCorridos": 30,
    "articulo": "Art. 5 Ley 19.628 (mod. Ley 21.719)",
    "articuloPlazo": "Art. 11 Ley 19.628 (mod. Ley 21.719)",
    "venceEl": "2026-10-23T23:59:59-03:00",
    "diasRestantes": 3,
    "prorrogableDias": 30
  },
  "bitacora": [
    { "evento": "recibida", "en": "2026-09-23T13:05:00Z" },
    { "evento": "pii_enmascarada", "en": "2026-09-23T13:05:00Z", "detalle": "RUT · EMAIL" },
    { "evento": "triaje_ia", "en": "2026-09-23T13:05:04Z", "detalle": "gemini-3.5-flash-lite" },
    { "evento": "aprobada", "en": "2026-10-20T15:42:10Z", "detalle": "Editada por Oficial" }
  ]
}
```
