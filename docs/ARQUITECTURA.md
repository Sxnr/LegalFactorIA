# Arquitectura · LegalFactorIA

> Entregable 04 (Estándar SOHO). Describe el sistema tal como está en la rama `feature/integracion-mvp` al
> 23-10-2026: cada dato sale del código, de mediciones con fecha o de documentación oficial citada.
> Contrato front ↔ back: [`entrega-final/CONTRATO_API.md`](entrega-final/CONTRATO_API.md). Seguridad:
> [`../SECURITY.md`](../SECURITY.md).

---

## 1. Componentes

| Capa | Tecnología | Dónde |
|:--|:--|:--|
| Frontend | React 19 · Vite 7 · TypeScript · Tailwind 4 · shadcn/ui | `src/` · `/` (ciudadano) y `/admin` (Oficial) |
| API | FastAPI · Pydantic V2 · Python 3.14 | `backend/main.py` |
| Triaje IA | `google-genai` · Gemini con salida JSON estructurada | `backend/arco_service.py` |
| Contratos | Modelos Pydantic | `backend/schemas.py` |
| Plazo legal | Cálculo determinístico (sin LLM) | `backend/plazos.py` |
| Datos | Almacén en memoria del proceso | `AlmacenSolicitudes` en `backend/arco_service.py` |
| Despliegue | Render (API) · Vercel (frontend) | `render.yaml` · `vercel.json` (configurado, aún sin URL pública) |

---

## 2. Flujo de una solicitud

```mermaid
flowchart TD
    CIU["Ciudadano<br/>formulario en /"] -->|"POST /api/analizar-arco<br/>texto de 10 a 4000 caracteres"| CUPO{"Cupo por IP<br/>10 cada 60 s"}
    CUPO -->|"excedido"| R429["429 + Retry-After"]
    CUPO -->|"dentro del cupo"| PII["sanitizar_pii<br/>RUT, correo y móvil enmascarados"]
    PII --> DELIM["Texto delimitado como dato no confiable<br/>etiquetas reclamo_ciudadano"]
    DELIM --> GP["Gemini principal<br/>gemini-3.5-flash-lite<br/>tiempo límite 8 s"]
    GP -->|"504: reintento a los 2 s"| GP
    GP -->|"429 sin cuota, 503 sobrecarga o 8 s sin respuesta: de inmediato"| GR["Gemini respaldo<br/>gemini-3.8-flash · razonamiento low<br/>tiempo límite 20 s"]
    GP -->|"JSON recibido"| VAL["Validación<br/>Pydantic AnalisisIA + anti-inyección"]
    GR -->|"JSON recibido"| VAL
    GP -->|"falla sin presupuesto"| TM["Triaje manual<br/>pendiente, prioridad Alta, sin clasificar"]
    GR -->|"falla"| TM
    VAL -->|"salida sospechosa dos veces"| TM
    VAL -->|"válido"| ALM[("Almacén en memoria<br/>plazo legal plazos.py + bitácora")]
    TM --> ALM
    ALM -->|"GET /api/solicitudes<br/>X-Admin-Token"| BAN["Bandeja del Oficial<br/>/admin"]
    BAN -->|"PATCH /api/solicitudes/id/estado<br/>aprobar, editar, rechazar o reabrir"| FIRMA["Firma humana<br/>resueltoEn + evento en la bitácora"]
    FIRMA --> ALM
```

1. **Entrada.** El portal no pide login. Pydantic rechaza textos fuera de 10–4.000 caracteres (`422`) y el
   limitador por IP corta el abuso (`429`).
2. **Minimización.** `sanitizar_pii()` reemplaza RUT, correos y móviles chilenos por marcadores
   (`[RUT_PROTEGIDO]`…) antes de que el texto salga hacia Google. El texto original queda solo en el almacén.
3. **Triaje IA.** El reclamo viaja delimitado como dato no confiable, con un prompt legal fijo y un esquema de
   salida obligatorio. La respuesta se valida con Pydantic y se revisa contra señales de inyección.
4. **Degradación segura.** Si ningún modelo entrega una respuesta válida dentro de ~25 s, la solicitud entra
   igual, en triaje manual: el ciudadano recibe `200` y nunca un `5xx`.
5. **Registro.** El almacén guarda la solicitud con su plazo legal (30 días corridos, calculado por código) y
   una bitácora: recibida → PII enmascarada → triaje (modelo que respondió, o motivo del triaje manual).
6. **Decisión humana.** Solo el Oficial, con `X-Admin-Token`, ve la bandeja y decide. Aprobar fija `resueltoEn`
   y registra si el borrador se aprobó sin edición o editado; resolver dos veces responde `409`.

### Intentos al modelo dentro del presupuesto de ~25 s

```mermaid
sequenceDiagram
    autonumber
    participant API as API · triar_texto
    participant P as gemini-3.5-flash-lite
    participant R as gemini-3.8-flash
    API->>P: intento 1 (límite 8 s)
    alt JSON válido
        P-->>API: análisis → triaje IA
    else 429 sin cuota, 503 sobrecarga o 8 s sin respuesta
        P-->>API: 429 / 503 / timeout
        API->>R: intento 2 inmediato (límite 20 s o lo que quede de 25 s)
        R-->>API: análisis o error
    else 504
        P-->>API: error transitorio
        API->>P: intento 2 tras 2 s (solo si quedan al menos 5 s)
    end
    Note over API: sin respuesta válida → triaje manual (200, pendiente)
```

---

## 3. Endpoints

| Método | Ruta | Acceso | Respuestas |
|:--|:--|:--|:--|
| `POST` | `/api/analizar-arco` | público · 10 req/IP cada 60 s | `200` (triaje IA o manual) · `422` texto inválido · `429` cupo |
| `GET` | `/api/solicitudes` | `X-Admin-Token` | `200` bandeja · `401` token ausente o incorrecto · `503` servidor sin `ADMIN_TOKEN` |
| `PATCH` | `/api/solicitudes/{id}/estado` | `X-Admin-Token` | `200` · `401`/`503` · `404` · `409` ya resuelta · `422` borrador inválido o triaje manual sin resolución |
| `POST` | `/api/demo/reset` | `DEMO_MODE=true` + `X-Admin-Token` · 3 req/IP cada 60 s | `200` · `404` fuera de demo · `401`/`503` · `429` |
| `GET` | `/health` | público | `200` · `{estado, servicio, version, commit, rama}` |
| `GET` | `/api/estado` | público | `200` · lo mismo que `/health`; lo usa el frontend (los bloqueadores cortan `/health`) |
| `GET` | `/docs` · `/openapi.json` | público | Swagger y esquema OpenAPI |

Todas las respuestas llevan cabeceras de seguridad; bajo `/api/*` además `Content-Security-Policy:
default-src 'none'; frame-ancestors 'none'`. CORS acepta solo los orígenes de `FRONTEND_ORIGIN` (más los de
Vite en localhost fuera de producción), sin credenciales.

---

## 4. Modelos (`backend/schemas.py`)

| Modelo | Rol | Campos clave |
|:--|:--|:--|
| `AnalisisIA` | Esquema que debe devolver Gemini (`response_schema`) | `tipo_derecho` (ACCESO, RECTIFICACION, CANCELACION, OPOSICION, PORTABILIDAD) · `urgencia` (Alta, Media, Baja) · `justificacion_urgencia` (20–300) · `resumen_ia` (20–600) · `borrador_resolucion` (50–4.000) |
| `AnalizarRequest` | Cuerpo de `POST /api/analizar-arco` | `texto` (10–4.000) |
| `RespuestaAnalisis` | Solicitud registrada (raíz de cada respuesta) | campos legales en snake_case · `estado` legal · `pii_protegida` · `triaje_manual` · `motivo_triaje_manual` · `frontend` |
| `VistaFrontend` | Bloque `frontend` en camelCase para React | `tipoDerecho` (`null` solo en triaje manual) · `estado` (pendiente, aprobada, rechazada) · `borradorResolucion` · `borradorOriginalIA` · `editadoPorOficial` · `resueltoEn` · `plazo` · `bitacora` |
| `PlazoLegal` | Plazo calculado por `plazos.py` | `diasCorridos` (30) · `articulo` · `articuloPlazo` (Art. 11) · `venceEl` (23:59:59 hora de Chile) · `diasRestantes` · `prorrogableDias` (30) |
| `EventoBitacora` | Un paso del expediente | `evento` (recibida, pii_enmascarada, triaje_ia, triaje_manual, aprobada, rechazada, reabierta) · `en` · `detalle` |
| `ActualizarEstadoRequest` | Cuerpo del `PATCH` | `estado` · `borrador_resolucion` (50–4.000, solo al aprobar) |

---

## 5. Datos

| Dato | Dónde vive | Viaja a Google | Retención |
|:--|:--|:--|:--|
| Texto original del ciudadano | Almacén en memoria (`textoLibre`) | No | Hasta reiniciar el proceso o resetear la demo |
| Texto saneado con RUT, correo y móvil enmascarados | Solo en la petición a Gemini | Sí | Según los términos de la API de Gemini (ver §7) |
| Análisis, borrador, plazo y bitácora | Almacén en memoria | — | Igual que el texto original |
| Token del Oficial y API key | Variables de entorno | No | No se registran en logs |
| Logs del backend | Salida estándar del proceso | No | Solo tipo de error y código HTTP, sin textos ni claves |

* No hay base de datos ni escritura a disco: cada reinicio vuelve a las 3 solicitudes semilla sintéticas
  (ingresadas hace 27, 22 y 2 días, para mostrar plazos en rojo, ámbar y holgados).
* Todo dato del sistema es sintético; no se procesan personas reales.

---

## 6. Dependencias

| Ámbito | Dependencia | Versión |
|:--|:--|:--|
| Backend (`backend/requirements.txt`, fijadas) | fastapi · uvicorn · pydantic · python-dotenv · google-genai · tzdata | 0.143.2 · 0.54.0 · 2.14.1 · 1.2.4 · 2.31.0 · ≥ 2024.1 |
| Intérprete | Python | 3.14.8 (local, venv limpio y `PYTHON_VERSION` de Render) |
| Frontend (`package.json`) | react · react-dom · react-router-dom · lucide-react · radix-ui · tailwindcss · vite · typescript | ^19.2.0 · ^19.2.0 · ^7.18.4 · ^1.58.0 · ^1.8.1 · ^4.3.3 · ^7.1.0 (instalada 7.3.7) · ^5.9.0 |
| Node.js | exigido por Vite 7.3.7 | `^20.19.0 \|\| >=22.12.0` |
| Servicios externos | API de Gemini (plan gratuito) | modelos `gemini-3.5-flash-lite` (principal) y `gemini-3.8-flash` (respaldo) |
| Servicios externos | Render (API) · Vercel (frontend) | plan gratuito de Render; ver `render.yaml` y `vercel.json` |

---

## 7. Límites conocidos

| Límite | Hecho | Mitigación actual / plan |
|:--|:--|:--|
| **Plan gratuito de Gemini y datos personales** | Los términos de la API (sección *Unpaid Services*) indican que Google usa el contenido enviado y las respuestas para mejorar sus productos, que revisores humanos pueden leerlos y: *"Do not submit sensitive, confidential, or personal information to the Unpaid Services"*. | Solo datos sintéticos. Antes de usar casos reales (pilotos del plan a 90 días) hay que resolver este punto. |
| **Enmascaramiento parcial de PII** | `sanitizar_pii()` cubre RUT, correos y móviles chilenos; nombres, direcciones y teléfonos fijos llegan al modelo sin enmascarar. | Aceptable solo con datos sintéticos. |
| **Cuota gratuita** | Medición del 20-10-2026: 6 de 16 llamadas recibieron `429 RESOURCE_EXHAUSTED` y una `503` tras 41 s. | Modelo de respaldo, triaje manual y key de la demo en un proyecto de Google distinto (la cuota es por proyecto). |
| **Latencia** | Principal `gemini-3.5-flash-lite`: con el borrador como resolución de fondo, 3,4–3,7 s (medición interna, 3 llamadas, 21-10-2026); ese día otra llamada se cortó en el límite de 8 s. Antes, con borradores breves: mediana 2,3 s (8 llamadas). Respaldo `gemini-3.8-flash`: mediana 17,1 s, rango 6,4–43,5 s (5 llamadas, 20-10-2026); 2 de 5 superaron el límite de 20 s. | El principal se corta a los 8 s (más del doble de lo medido) para que el respaldo tenga al menos ~17 s; si tampoco responde, la solicitud pasa a triaje manual. Con resoluciones largas el respaldo `gemini-3.8-flash` (mediana 17,1 s) a menudo no alcanza. **Plan a 90 días:** usar como respaldo otro modelo ligero con cuota propia, verificado en el catálogo de la key. El ciudadano nunca espera más de ~25 s. |
| **Precisión del modelo ligero** | El 20-10-2026 calificó la cesión de datos de salud sin consentimiento como infracción grave (10.000 UTM) y no gravísima. Se agregó al prompt la regla explícita (art. 34 quáter prevalece) y el 21-10-2026 acertó 4 de 4, y 2 de 2 con casos de salud redactados con otro vocabulario (tratamiento psiquiátrico, examen de VIH); en esos 2 el borrador citó el artículo del derecho (art. 7). Su justificación repetía la frase del ejemplo de salud del prompt; se reemplazó el ejemplo por la instrucción de nombrar el dato, quién lo cedió o difundió y a quién, y el 21-10-2026 (1 llamada) respondió "el área de personal difundió el resultado de un examen de VIH a todo el equipo…". | El Oficial revisa todo borrador; la bitácora indica qué modelo respondió; set de casos de prueba ciega en el plan a 90 días. |
| **Almacenamiento en memoria** | Un solo proceso; los datos se pierden al reiniciar. Render gratuito duerme el servicio tras 15 min sin tráfico (despertar toma ~1 min). | Persistencia en el plan a 90 días. |
| **Identidad del Oficial** | Token compartido; no hay usuarios nominativos y la bitácora vive en memoria (no es inmutable). | Usuarios con sesión y auditoría persistente en el plan a 90 días. |
| **Rate limit evadible** | Detrás del proxy de Render se usa la primera IP de `X-Forwarded-For`, que un cliente puede falsificar (verificado en local). | Límite en el borde de la red en el plan a 90 días. |
| **Cobertura del clasificador** | Clasifica 5 derechos; bloqueo (art. 8 ter) y decisiones automatizadas (art. 8 bis) no se clasifican aparte. | Ampliar el esquema cuando se valide con usuarios. |
| **Integración del frontend** | El frontend aún no envía `X-Admin-Token` ni maneja `triajeManual` / `tipoDerecho: null`. | Pendiente en la rama del frontend. |
| **Pruebas** | 97 tests automáticos con el LLM simulado; no hay pruebas automáticas contra el modelo real (por cuota). | Verificación manual con llamadas reales solo cuando se decide gastar cuota. |

Fuentes: términos de la API de Gemini (`ai.google.dev/gemini-api/terms`), documentación de Render
(`render.com/docs/free`, `render.com/docs/python-version`), consultados el 20-10-2026.
