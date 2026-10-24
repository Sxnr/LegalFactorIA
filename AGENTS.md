# Directrices del proyecto LegalFactorIA — para agentes de IA

> **Nota para Agentes de IA / Asistentes de Código:** Este documento contiene las directrices arquitectónicas, de negocio y de diseño (UI/UX) del proyecto. Lee y respeta estrictamente estas reglas antes de proponer, modificar o generar cualquier fragmento de código. El README de producto (propuesta de valor, instalación y arquitectura) vive en [`README.md`](README.md).

---

## 1. Propósito del MVP (Contexto de Negocio)
Validar si las empresas medianas en Chile logran gestionar solicitudes de derechos **ARCO+ (Acceso, Rectificación, Cancelación, Oposición y Portabilidad)** bajo la nueva **Ley 21.719** de Protección de Datos Personales (que modifica la Ley 19.628; plena vigencia desde el 1 de diciembre de 2026) a tiempo, mediante un clasificador automatizado con Inteligencia Artificial. El marco legal que se usa en todo el proyecto está en la [sección 7](#7-marco-legal-vigente-usar-siempre-estos-datos).

* **Resultado esperado:** que el Oficial de Cumplimiento apruebe, con o sin edición, las resoluciones que propone la IA y que todas salgan dentro del plazo legal. **No se publican cifras de tiempo ni de ahorro** (ni en la app, el deck, el speech ni el video) hasta medirlas en el piloto del plan a 90 días; la medición técnica interna de la IA vive solo en `docs/ARQUITECTURA.md` §7 y `docs/ESTANDAR_SOHO.md`, con n y fecha.
* **Principio operativo central ("Humano en el Loop"):** La IA **nunca** responde directamente al ciudadano. La IA clasifica el derecho, evalúa la urgencia (y explica el porqué en `justificacionUrgencia`), resume el caso y redacta un borrador de resolución. El Oficial de Cumplimiento humano revisa el triaje en su panel y aprueba la resolución con un clic.
* **Filosofía de construcción:** *Lean Startup / Cupcake MVP*. Construimos exclusivamente lo mínimo necesario para validar la hipótesis de negocio sin sobreingeniería (sin sistemas de login complejos, sin filtros avanzados innecesarios en esta etapa).

---

## 2. Stack Tecnológico y Arquitectura
* **Frontend:** React 19 + Vite + TypeScript.
* **Estilos y UI:** Tailwind CSS + **shadcn/ui** (primitivas de Radix UI).
* **Enrutamiento:** `react-router-dom` con dos flujos principales:
  * `/` (`SolicitudPage.tsx`): Portal público ciudadano de cero fricción (formulario de texto libre).
  * `/admin` (`DashboardPage.tsx`): Panel de control administrativo para el Oficial de Cumplimiento.
* **Backend:** Python con FastAPI + integración LLM (Gemini) + validación Pydantic V2.
* **Alias de importación:** Configurado con `@/` apuntando directamente a `./src/`.

---

## 3. Directrices de Diseño y Experiencia de Usuario (UI/UX)

### Estética Visual ("Color Mundo")
* **Concepto:** *"Papel de expediente, tinta oscura, sello de oficina, archivo legal, luz de sala de lectura"*.
* **Lo que rechazamos explícitamente:** Prohibido generar diseños con aspecto de "dashboard SaaS morado genérico", gradientes neón o tarjetas sobrecargadas de sombras innecesarias. Priorizamos la sobriedad, el alto contraste, bordes sutiles y tipografías limpias/monoespaciadas para folios y RUTs.
* **Paleta real:** marco oscuro *stone* (`--papel` #1c1917, `--tarjeta` #24211f, `--tinta` #e7e5e4, `--tenue` #a8a29e) con tarjetas claras; acento cobre (#B8683A / #E0A47E) **solo para la marca**; `/admin` trabaja sobre fondo claro. Sin gradientes morados ni dashboards SaaS genéricos.

### Principios de Don Norman (*The Design of Everyday Things*)
Todo componente generado debe respetar estos tres pilares:
1. **Affordances (Permisividades):** Las acciones primarias deben ser evidentes. En cada fila de la tabla administrativa, el botón `"Aprobar Resolución"` es el protagonista interactivo.
2. **Signifiers (Significantes Visuales):** El Oficial de Cumplimiento no debe leer el reclamo completo para saber qué es crítico. Usamos etiquetas (`Badge`) con codificación semántica estricta para la urgencia:
   * 🔴 **Alta:** Tonos rojos/carmesí oscuros con texto claro.
   * 🟡 **Media:** Tonos ámbar/amarillos sutiles.
   * 🟢 **Baja:** Tonos esmeralda/verdes o grises neutros.
3. **Feedback (Retroalimentación):** Toda acción humana debe devolver una respuesta visual inmediata. Al hacer clic en `"Aprobar Resolución"`, el estado del caso debe cambiar visualmente a `"Aprobado"`, el botón debe deshabilitarse o transformarse en un indicador de éxito, y la fila debe reflejar que ya fue gestionada.

---

## 4. Contrato de Datos y Casos Sintéticos
Para efectos de validación y demostración técnica, el Frontend consume datos estructurados (ya sea desde `src/lib/mockData.ts` o vía API REST desde FastAPI).

### Regla de Jerarquía Visual en la Tabla (`SolicitudTable.tsx`)
El reclamo original del ciudadano (`textoLibre` / `mensaje_original`) suele ser caótico y emocional; **no debe ser el elemento principal de lectura en la tabla**. Los protagonistas visuales de cada fila deben ser:
1. **Folio y plazo:** folio, fecha de ingreso y semáforo del plazo legal (la identidad del titular no ocupa columna: la PII viaja enmascarada a la IA y la tabla solo indica qué tipos se protegieron).
2. **Clasificación Legal:** Tipo de derecho ARCO+ (`ACCESO`, `RECTIFICACIÓN`, `CANCELACIÓN`, `OPOSICIÓN`, `PORTABILIDAD`).
3. **Nivel de Urgencia:** `Alta` | `Media` | `Baja`, acompañado siempre de su `justificacionUrgencia` (por qué esa prioridad según el riesgo: los hechos concretos del caso —qué dato, quién lo cedió o difundió y a quién— y la exposición a multas en UTM; el plazo legal de 30 días corridos lo calcula el backend y se muestra aparte).
4. **Triaje IA:** El `resumen_ia` conciso y el `borrador_resolucion` propuesto.
5. **Estado y Acción:** Botón de aprobación humana (`Pendiente de aprobación` $\rightarrow$ `Aprobada`), con el borrador editable y el acta en el expediente.

---

## 5. Reglas de Generación de Código para la IA
1. **Usa siempre `@/` para las importaciones** internas (ej. `import { Button } from "@/components/ui/button"`).
2. **Tipado estricto:** No uses `any` en TypeScript. Respeta las interfaces definidas en `src/lib/types.ts`.
3. **Reutiliza componentes de `src/components/ui/`:** Antes de crear un botón, tabla o etiqueta con HTML puro, verifica y utiliza los componentes de `shadcn/ui` ya instalados en el proyecto.
4. **Código limpio y modular:** Mantén la lógica de presentación clara y fácil de explicar bajo el método Feynman.
5. **Backend:** Python vive solo en `backend/`; datos exclusivamente sintéticos; toda respuesta del LLM se valida con Pydantic y lleva `estado: "Pendiente de aprobación humana"`.

---

## 6. Reglas inquebrantables del proyecto
1. **Python solo en `backend/`.** Nunca crear archivos `.py` fuera de esa carpeta.
2. **Datos 100 % sintéticos** en semillas, mocks y tests: nunca RUT, nombres, correos ni teléfonos de personas reales.
3. **Contrato aditivo:** no eliminar ni renombrar campos de `RespuestaAnalisis`, `VistaFrontend` ni `Solicitud`. La fuente de verdad entre frontend y backend es [`docs/entrega-final/CONTRATO_API.md`](docs/entrega-final/CONTRATO_API.md); si cambia la forma de un dato, se actualiza primero ese archivo.
4. **La IA nunca aprueba:** toda solicitud nace en estado `pendiente` (`"Pendiente de aprobación humana"`) y solo una persona (el Oficial de Cumplimiento) cambia su estado.
5. **Los plazos los calcula el código, nunca el LLM:** fecha de vencimiento, días restantes y artículo aplicable salen del backend.
6. **Secretos fuera del repo:** `backend/.env` nunca se lee, se imprime ni se commitea; solo `backend/.env.example` (sin valores reales) está versionado.
7. **Tests en verde:** la suite de `backend/` debe pasar completa y toda funcionalidad nueva trae su test.
8. **Estética "papel y tinta"** (sección 3): sin gradientes morados/azules ni plantillas genéricas de IA.

---

## 7. Marco legal vigente (usar siempre estos datos)
Ley 19.628 sobre protección de datos personales, **modificada por la Ley 21.719** (plena vigencia: **1 de diciembre de 2026**).

| Concepto | Regla |
|---|---|
| Plazo de respuesta | **30 días corridos** desde la fecha de ingreso de la solicitud, prorrogable **una sola vez** por otros 30 días corridos (art. 11). Es el mismo para todos los derechos. Si la solicitud se deniega, el titular tiene **30 días hábiles** para reclamar ante la Agencia. |
| Artículos por derecho | Acceso **art. 5** · Rectificación **art. 6** · Cancelación/Supresión **art. 7** · Oposición **art. 8** · Decisiones individuales automatizadas **art. 8 bis** (la revisión humana obligatoria responde a este derecho) · Bloqueo **art. 8 ter** · Portabilidad **art. 9**. |
| Multas | En **UTM** (art. 35; nunca en UF ni en pesos): leves hasta **5.000 UTM** o amonestación escrita, graves hasta **10.000 UTM**, gravísimas hasta **20.000 UTM**; en reincidencia, hasta el triple. |
| Qué conducta es qué | No responder, responder en forma incompleta o fuera de plazo una solicitud del titular: **leve** (art. 34 bis c). Ceder datos sin consentimiento u obstaculizar los derechos ARCO+: **grave** (art. 34 ter b y e). Tratar o ceder a sabiendas datos sensibles o de niños, niñas y adolescentes: **gravísima** (art. 34 quáter e). |
| Urgencia (Alta / Media / Baja) | Depende del **riesgo** para el titular (datos sensibles, menores de edad, fraude o comunicación de datos a terceros sin consentimiento), no de plazos distintos. |

No usar: "UF" como unidad de multa, "días hábiles" como plazo de respuesta (los días hábiles corresponden a otros trámites, como el reclamo ante la Agencia de Protección de Datos Personales), ni los arts. 14 a 18 para los derechos ARCO+.

Fuente: verificado el 20-10-2026 contra el texto oficial de la Biblioteca del Congreso Nacional (BCN): Ley 21.719 (idNorma 1209272) y Ley 19.628 en su versión vigente desde el 1-12-2026 (idNorma 141599).
