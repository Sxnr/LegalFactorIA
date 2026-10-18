# Directrices del proyecto LegalFactorIA — para agentes de IA

> **Nota para Agentes de IA / Asistentes de Código:** Este documento contiene las directrices arquitectónicas, de negocio y de diseño (UI/UX) del proyecto. Lee y respeta estrictamente estas reglas antes de proponer, modificar o generar cualquier fragmento de código. El README de producto (propuesta de valor, instalación y arquitectura) vive en [`README.md`](README.md).

---

## 1. Propósito del MVP (Contexto de Negocio)
Validar si las empresas medianas en Chile logran gestionar solicitudes de derechos **ARCO+ (Acceso, Rectificación, Cancelación, Oposición y Portabilidad)** bajo la nueva **Ley 21.719** de Protección de Datos Personales a tiempo, mediante un clasificador automatizado con Inteligencia Artificial.

* **Resultado esperado:** Reducir el tiempo de triaje legal de **20 minutos a 5 segundos** por caso.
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
* **Lo que rechazamos explícitamente:** Prohibido generar diseños con aspecto de "dashboard SaaS morado genérico", gradientes neón o tarjetas sobrecargadas de sombras innecesarias. Priorizamos la sobriedad, el alto contraste, bordes sutiles (`border-zinc-800`) y tipografías limpias/monoespaciadas para folios y RUTs.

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
1. **Identificación:** Nombre del ciudadano y RUT formateado.
2. **Clasificación Legal:** Tipo de derecho ARCO+ (`ACCESO`, `RECTIFICACIÓN`, `CANCELACIÓN`, `OPPOSICIÓN`, `PORTABILIDAD`).
3. **Nivel de Urgencia:** `Alta` | `Media` | `Baja`, acompañado siempre de su `justificacionUrgencia` (por qué prioridad, plazo legal + riesgo UF).
4. **Triaje IA:** El `resumen_ia` conciso y el `borrador_resolucion` propuesto.
5. **Estado y Acción:** Botón de aprobación humana (`Pendiente de aprobación` $\rightarrow$ `Aprobado`).

---

## 5. Reglas de Generación de Código para la IA
1. **Usa siempre `@/` para las importaciones** internas (ej. `import { Button } from "@/components/ui/button"`).
2. **Tipado estricto:** No uses `any` en TypeScript. Respeta las interfaces definidas en `src/lib/types.ts`.
3. **Reutiliza componentes de `src/components/ui/`:** Antes de crear un botón, tabla o etiqueta con HTML puro, verifica y utiliza los componentes de `shadcn/ui` ya instalados en el proyecto.
4. **Código limpio y modular:** Mantén la lógica de presentación clara y fácil de explicar bajo el método Feynman.
5. **Backend:** Python vive solo en `backend/`; datos exclusivamente sintéticos; toda respuesta del LLM se valida con Pydantic y lleva `estado: "Pendiente de aprobación humana"`.
