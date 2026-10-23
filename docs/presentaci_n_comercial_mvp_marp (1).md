---
marp: true
theme: default
paginate: true
lang: es
title: LegalFactorIA — Póliza de Continuidad Legal & Mitigación Ley 21.719
description: Pitch Ejecutivo · Radar 24/7 contra multas de hasta 10.000 UF, ROI, Arquitectura y Evidencia Funcional
---

<style>
/* ==========================================================================
   LegalFactorIA · ESTÉTICA DE EXPEDIENTE EJECUTIVO
   Papel: piedra muy oscura #1c1917 (stone-900) · Tinta: #e7e5e4 (stone-200)
   Acentos semánticos: Rojo oscuro (Urgencia Alta / Riesgo Legal) · Ámbar (Media)
   ========================================================================== */

section {
  --papel: #1c1917;
  --tarjeta: #24211f;
  --tinta: #e7e5e4;
  --tenue: #a8a29e;
  --fantasma: #78716c;
  --linea: #292524;
  --borde: #44403c;
  --urgencia: #7f1d1d;
  --urgencia-borde: #991b1b;
  --urgencia-tinta: #fecaca;
  --media: #78350f;
  --media-tinta: #fde68a;
  --mono: "Cascadia Mono", Consolas, ui-monospace, monospace;

  background: var(--papel) !important;
  color: var(--tinta) !important;
  font-family: "Inter", "Segoe UI", system-ui, -apple-system, sans-serif !important;
  font-size: 24px !important;
  line-height: 1.42 !important;
  letter-spacing: -0.006em;
  padding: 46px 64px 54px !important;
}

.cintillo {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 20px;
  font-family: var(--mono);
  font-size: 13px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--fantasma);
  border-bottom: 1px solid var(--borde);
  padding-bottom: 10px;
  margin-bottom: 24px;
}
.cintillo b { color: var(--tenue); font-weight: 600; }
.cintillo .reloj { color: var(--urgencia-tinta); white-space: nowrap; }

h1 { font-size: 52px !important; line-height: 1.06 !important; font-weight: 800 !important; letter-spacing: -0.03em !important; margin: 0.05em 0 0.2em !important; color: var(--tinta) !important; border-bottom: none !important; }
h2 { font-size: 36px !important; line-height: 1.12 !important; font-weight: 750 !important; letter-spacing: -0.02em !important; margin: 0 0 0.4em !important; color: var(--tinta) !important; border-bottom: none !important; }
h3 { font-size: 14px !important; font-weight: 600 !important; letter-spacing: 0.22em !important; text-transform: uppercase !important; color: var(--tenue) !important; margin: 0 0 12px !important; border-bottom: none !important; }
p { margin: 0.3em 0; }
strong { color: #fafaf9; font-weight: 750; }
em { font-style: normal; color: var(--tenue); }

code {
  font-family: var(--mono) !important;
  font-size: 0.82em !important;
  background: var(--linea) !important;
  border: 1px solid var(--borde) !important;
  border-radius: 3px;
  padding: 2px 8px;
  color: #fafaf9 !important;
  white-space: nowrap;
}

.formula-apertura {
  background: var(--tarjeta);
  border-left: 4px solid var(--urgencia-borde);
  border-top: 1px solid var(--borde);
  border-right: 1px solid var(--borde);
  border-bottom: 1px solid var(--borde);
  padding: 16px 22px;
  font-size: 21px;
  line-height: 1.45;
  color: var(--tinta);
  margin: 14px 0 22px;
}

.tarjetas { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin-top: 18px; }
.tarjeta { background: var(--tarjeta); border: 1px solid var(--borde); border-radius: 4px; padding: 14px 18px 16px; }
.tarjeta .etiqueta {
  display: block;
  font-family: var(--mono);
  font-size: 12px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--fantasma);
  border-bottom: 1px solid var(--linea);
  padding-bottom: 8px;
  margin-bottom: 10px;
}
.tarjeta .valor { font-size: 25px; font-weight: 750; line-height: 1.15; color: #fafaf9; }
.tarjeta .detalle { font-size: 16px; color: var(--tenue); line-height: 1.35; margin-top: 8px; }

section table { display: table !important; width: 100% !important; border-collapse: collapse !important; table-layout: fixed !important; margin: 10px 0 0 !important; }
section table th, section table td {
  border: 1px solid var(--borde) !important;
  padding: 11px 14px !important;
  text-align: left !important;
  vertical-align: top !important;
  background: var(--tarjeta) !important;
  color: var(--tinta) !important;
}
section table th {
  background: var(--linea) !important;
  font-family: var(--mono) !important;
  font-size: 13.5px !important;
  letter-spacing: 0.12em !important;
  text-transform: uppercase !important;
  color: #fafaf9 !important;
  font-weight: 600 !important;
}
section table td { font-size: 18px !important; line-height: 1.35 !important; }

.badge {
  display: inline-block;
  font-family: var(--mono);
  font-size: 12px;
  letter-spacing: 0.14em;
  padding: 2px 8px;
  border-radius: 3px;
  vertical-align: middle;
}
.badge.alta { background: var(--urgencia); border: 1px solid var(--urgencia-borde); color: var(--urgencia-tinta); }
.badge.media { background: var(--media); border: 1px solid #92400e; color: var(--media-tinta); }

blockquote {
  display: inline-block;
  margin: 18px 0 0;
  padding: 11px 22px;
  border: 2px solid var(--urgencia) !important;
  background: rgba(127, 29, 29, 0.12) !important;
  border-radius: 3px;
}
blockquote p {
  margin: 0;
  font-family: var(--mono);
  font-size: 17px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--urgencia-tinta);
}

.marco-captura {
  border: 2px dashed var(--borde);
  background: #181513;
  border-radius: 4px;
  padding: 18px;
  text-align: center;
  margin-top: 12px;
}
.marco-captura img {
  max-height: 290px;
  width: auto;
  border: 1px solid var(--borde);
  border-radius: 3px;
}
.marco-captura .leyenda-img {
  font-family: var(--mono);
  font-size: 13px;
  color: var(--tenue);
  margin-top: 8px;
  letter-spacing: 0.08em;
}

.apa-list p {
  font-size: 15.5px;
  line-height: 1.42;
  padding-left: 28px;
  text-indent: -28px;
  margin: 10px 0;
  color: var(--tenue);
}
.apa-list a { color: var(--urgencia-tinta) !important; text-decoration: underline !important; }
</style>

<!-- LÁMINA 1: APERTURA Y TESIS DE INVERSIÓN -->
<div class="cintillo">
  <span><b>LEGALFACTORIA</b> · PÓLIZA DE CONTINUIDAD LEGAL · LEY 21.719</span>
  <span class="reloj">LÁMINA 01 / 10 · APERTURA</span>
</div>

# El reclamo del viernes al cierre<br>cuesta <span style="color:#fecaca;">10.000 UF</span> el martes.

<div class="formula-apertura">
  <b>Nuestra Promesa:</b> Para <b>Carolina Méndez (Encargada de Cumplimiento en empresa mediana)</b>, que sufre el riesgo de que un reclamo ARCO+ ingrese cuando el equipo tiene la guardia baja y venza el plazo legal de 2 días hábiles, <b>LegalFactorIA</b> entrega un radar 24/7 que clasifica la urgencia, protege los datos del cliente y prepara el borrador legal de forma <b>mucho más rápida y dinámica que el flujo manual</b>, evitando multas de hasta <b>10.000 UF (~5.600 UTM)</b> con aprobación humana en un clic.
</div>

<div class="tarjetas">
  <div class="tarjeta">
    <span class="etiqueta">Exposición Legal (Ley 21.719)</span>
    <div class="valor">5.000 – 10.000 UF</div>
    <div class="detalle">~2.800 a ~5.600 UTM por plazos vencidos o mal gestionados</div>
  </div>
  <div class="tarjeta">
    <span class="etiqueta">Ventana Crítica (Guardia Baja)</span>
    <div class="valor">2 días hábiles</div>
    <div class="detalle">Plazo fatal para Acceso, Rectificación y Oposición</div>
  </div>
  <div class="tarjeta">
    <span class="etiqueta">Continuidad Operativa</span>
    <div class="valor">Radar 24/7 + HITL</div>
    <div class="detalle">IA prepara al instante · Humano firma a primera hora del lunes</div>
  </div>
</div>

---

<!-- LÁMINA 2: USUARIO OBJETIVO Y ALTERNATIVA ACTUAL (COMPETENCIA REAL) -->
<div class="cintillo">
  <span><b>LEGALFACTORIA</b> · PERFIL DE USUARIO & COMPETENCIA REAL</span>
  <span class="reloj">LÁMINA 02 / 10 · EL PUNTO CIEGO</span>
</div>

## Quién sufre el problema y qué pasa hoy con la guardia baja

**Usuario Objetivo:** **Carolina Méndez**, Oficial de Cumplimiento (*Compliance Officer*) en una empresa mediana en Chile (financiera, retail o salud). Gestiona un promedio de **30 solicitudes ARCO+ al mes** junto a decenas de otras tareas regulatorias.

| Etapa del flujo manual actual (Competencia Real) | Herramienta usada hoy | Qué ocurre un viernes al cierre de la jornada |
| :--- | :--- | :--- |
| **1. Recepción del reclamo libre** del cliente | Casilla `contacto@empresa.cl` | Queda enterrado entre decenas de correos sin alerta de prioridad. |
| **2. Validación de identidad y PII** del titular | Planilla Excel / CRM interno | Cruce manual lento y estático; datos sensibles expuestos en texto plano. |
| **3. Calificación jurídica y cálculo de plazo** | PDF de la Ley N.° 21.719 | Recién el lunes se descubre que era una **Oposición** con plazo fatal de 2 días. |
| **4. Redacción de resolución** desde cero | Plantilla en Microsoft Word | Cuello de botella operativo; en picos de demanda el plazo vence el martes. |

> **Tu competencia real no es otro software: es el correo sin abrir durante el fin de semana.**

---

<!-- LÁMINA 3: PROBLEMA, LEGALIDAD Y EVIDENCIA DE MULTAS -->
<div class="cintillo">
  <span><b>LEGALFACTORIA</b> · MATEMÁTICA LEGAL PURA (DIARIO OFICIAL)</span>
  <span class="reloj">LÁMINA 03 / 10 · RIESGO TARIFADO</span>
</div>

## No vendemos velocidad aislada: vendemos protección contra multas tarifadas

La **Ley N.° 21.719** (Biblioteca del Congreso Nacional de Chile) establece plazos fatales e infracciones objetivas. Un solo reclamo no clasificado a tiempo activa el régimen sancionatorio:

| Hecho Normativo Acreditable | Exigencia / Sanción Oficial | Impacto en la Integridad del Negocio y del Cliente |
| :--- | :--- | :--- |
| **Plazo Fatal Crítico (Art. ARCO+)** | **2 días hábiles** (Acceso, Rectificación, Oposición) y **10 días hábiles** (Portabilidad). | Si entra un viernes en la tarde y nadie lo detecta, el martes a medianoche la empresa ya está en **infracción legal**. |
| **Infracciones Leves** | Multas de hasta **5.000 UF** (*~2.800 UTM* / ~$190M CLP). | Aplicable por retrasos formales o falta de trazabilidad en la respuesta al ciudadano titular de los datos. |
| **Infracciones Graves** | Multas de hasta **10.000 UF** (*~5.600 UTM* / ~$380M CLP). | Por vulnerar derechos de los titulares, omitir respuestas reiteradamente o exponer PII sin resguardo. |
| **Fuga por *Shadow AI*** | Uso de IA pública sin sanitización | Abogados pegando RUTs reales en chatbots abiertos vulneran el principio de minimización de datos. |

---

<!-- LÁMINA 4: PROPUESTA DE VALOR, MÉTRICAS Y ROI -->
<div class="cintillo">
  <span><b>LEGALFACTORIA</b> · CASO DE NEGOCIO & RETORNO DE INVERSIÓN</span>
  <span class="reloj">LÁMINA 04 / 10 · PROPUESTA DE VALOR & ROI</span>
</div>

## El Caso de Negocio: Póliza Financiera + Eficiencia Operativa

¿Por qué un Gerente General o Comité de Riesgo aprueba LegalFactorIA? Porque **evitar una sola multa leve financia décadas de operación** y garantiza el respeto irrestricto a los derechos del cliente:

| Indicador Clave (KPI) | Sin LegalFactorIA (Guardia Baja) | Con LegalFactorIA (Radar Activo 24/7) | Retorno de Inversión (ROI) Proyectado |
| :--- | :--- | :--- | :--- |
| **Detección en horario crítico** | Ciega hasta el siguiente día hábil | **Dinámica e inmediata** con semáforo rojo/ámbar | **100 % de visibilidad** sobre plazos fatales de 2 días hábiles. |
| **Exposición a Multas (Ley 21.719)** | Alta en picos de demanda o feriados | **Mitigada y documentada** con bitácora auditable | **5.000 a 10.000 UF (~2.800–5.600 UTM)** en multas evitadas. |
| **Protección de Datos del Cliente** | RUT y correos expuestos en lectura | **`sanitizar_pii()` automático** antes de tocar el LLM | Cumplimiento nativo del deber de confidencialidad y seguridad. |
| **Carga Operativa (30 casos/mes)** | Proceso manual lento, repetitivo y fragmentado | **Triaje ágil y dinámico** + firma humana en 1 clic | **Liberación de capacidad legal** para litigios y casos de fondo. |

---

<!-- LÁMINA 5: ARQUITECTURA DE INFORMACIÓN VISIBLE -->
<div class="cintillo">
  <span><b>LEGALFACTORIA</b> · ARQUITECTURA DE INFORMACIÓN & SEGURIDAD</span>
  <span class="reloj">LÁMINA 05 / 10 · FLUJO VISIBLE</span>
</div>

## Cómo opera el radar: El ciudadano escribe, el Oficial decide

Arquitectura diseñada bajo el principio de **Responsabilidad Demostrable** y seguridad *fail-closed* (Contrato API §3):

| **1 · PORTAL CIUDADANO** | **2 · RADAR & SANITIZADOR IA** | **3 · BANDEJA DEL OFICIAL** | **4 · FIRMA HUMANA (HITL)** |
| :--- | :--- | :--- | :--- |
| Ruta pública `/` | FastAPI + Pydantic V2 + Gemini | Ruta protegida `/admin` | Acción explícita en 1 clic |
| Texto libre sin fricción para ejercer derechos ARCO+ en cualquier horario (24/7). | Enmascara `[RUT_PROTEGIDO]`, evalúa en `<reclamo_ciudadano>` y genera urgencia y borrador de forma dinámica. | Acceso con `X-Admin-Token` en `sessionStorage` (bloqueo duro ante error `401`/`503`). | El Oficial edita el borrador si lo requiere y aprueba (`Pendiente` → `Aprobada`). |

> **REGLA DE ORO ARQUITECTÓNICA: LA IA NUNCA RESPONDE SOLA AL CLIENTE**
> El algoritmo clasifica, protege la privacidad y redacta en horario inhábil — pero el humano firma a primera hora.

---

<!-- LÁMINA 6: PROTOTIPO EN PANTALLA (PARTE 1: INGRESO Y SEGURIDAD) -->
<div class="cintillo">
  <span><b>LEGALFACTORIA</b> · EVIDENCIA FUNCIONAL DEL PROTOTIPO (1/3)</span>
  <span class="reloj">LÁMINA 06 / 10 · PORTAL CIUDADANO</span>
</div>

## Prototipo en Pantalla · 01. Captura sin fricción 24/7

El cliente ejerce su derecho ARCO+ en lenguaje natural un viernes por la noche, sin formularios intimidantes que obstaculicen sus derechos legales:

<div class="marco-captura">
  <!-- Reemplaza la ruta si cambias el nombre de tu imagen -->
  <img src="capturas/captura-01-formulario.png" alt="Captura 01 - Portal Ciudadano ARCO+" />
  <div class="leyenda-img">[ESPACIO PARA CAPTURA 01: <code>capturas/captura-01-formulario.png</code> · Ruta <code>/</code> con relato libre ingresado y límite anti-inyección de 4.000 caracteres]</div>
</div>

* **Defensa activa desde el borde:** Control automático de abuso por IP (`HTTP 429`) y sanitización instantánea de datos personales antes de procesar.

---

<!-- LÁMINA 7: PROTOTIPO EN PANTALLA (PARTE 2: BANDEJA Y SEMÁFORO) -->
<div class="cintillo">
  <span><b>LEGALFACTORIA</b> · EVIDENCIA FUNCIONAL DEL PROTOTIPO (2/3)</span>
  <span class="reloj">LÁMINA 07 / 10 · RADAR DEL OFICIAL</span>
</div>

## Prototipo en Pantalla · 02. Semáforo de Urgencia y Explicabilidad

Al abrir `/admin` e ingresar su token de sesión, Carolina ve inmediatamente las alertas rojas (`ALTA`) que vencen en 2 días hábiles, la `justificacionUrgencia` con su exposición en UF y el borrador editable:

<div class="marco-captura">
  <!-- Reemplaza la ruta si cambias el nombre de tu imagen -->
  <img src="capturas/captura-02-bandeja.png" alt="Captura 02 - Bandeja del Oficial de Cumplimiento" />
  <div class="leyenda-img">[ESPACIO PARA CAPTURA 02: <code>capturas/captura-02-bandeja.png</code> · Ruta <code>/admin</code> mostrando semáforo <span class="badge alta">ALTA</span>, PII protegida y borrador listo]</div>
</div>

* **Seguridad verificada:** Si el token es inválido (`401`) o el servidor no tiene credenciales (`503`), el panel bloquea los datos de prueba (*fail-closed*).

---

<!-- LÁMINA 8: PROTOTIPO EN PANTALLA (PARTE 3: APROBACIÓN Y ACTA) -->
<div class="cintillo">
  <span><b>LEGALFACTORIA</b> · EVIDENCIA FUNCIONAL DEL PROTOTIPO (3/3)</span>
  <span class="reloj">LÁMINA 08 / 10 · FIRMA HUMANA & ACTA</span>
</div>

## Prototipo en Pantalla · 03. Aprobación en 1 Clic y Bitácora

El Oficial revisa o edita el texto propuesto de forma ágil y presiona **"Aprobar resolución"**, dejando registro en la bitácora y actualizando en vivo las métricas de protección de negocio:

<div class="marco-captura">
  <!-- Reemplaza la ruta si cambias el nombre de tu imagen -->
  <img src="capturas/captura-03-aprobado.png" alt="Captura 03 - Expediente Aprobado y Métrica Norte" />
  <div class="leyenda-img">[ESPACIO PARA CAPTURA 03: <code>capturas/captura-03-aprobado.png</code> · Estado cambiado a <code>Aprobada</code>, bitácora actualizada y tarjeta de ROI en vivo]</div>
</div>

* **Trazabilidad ante fiscalización:** La empresa obtiene evidencia auditable de que la solicitud fue atendida dentro del plazo legal y firmada por un responsable humano.

---

<!-- LÁMINA 9: PLAN DE NEGOCIO A 90 DÍAS Y VALIDACIÓN -->
<div class="cintillo">
  <span><b>LEGALFACTORIA</b> · HOJA DE RUTA COMERCIAL & DESPLIEGUE</span>
  <span class="reloj">LÁMINA 09 / 10 · PLAN A 90 DÍAS</span>
</div>

## Plan de Negocio y Escalamiento a 90 Días (Estándar SOHO)

Transición desde el MVP validado (con 22 pruebas automatizadas de seguridad pasando) hacia un piloto comercial en empresas medianas reguladas:

<div class="tarjetas">
  <div class="tarjeta">
    <span class="etiqueta">Días 1 – 30 · Piloto Controlado</span>
    <div class="valor">Validación con Oficial</div>
    <div class="detalle">Despliegue junto a 2 Oficiales de Cumplimiento reales procesando flujo histórico para calibrar precisión jurídica y edición de borradores.</div>
  </div>
  <div class="tarjeta">
    <span class="etiqueta">Días 31 – 60 · Persistencia & Sello</span>
    <div class="valor">Base de Datos + RBAC</div>
    <div class="detalle">Migración de memoria a PostgreSQL cifrado, autenticación corporativa (SSO/JWT) y exportación de Actas de Resolución firmadas en PDF.</div>
  </div>
  <div class="tarjeta">
    <span class="etiqueta">Días 61 – 90 · Go-To-Market B2B</span>
    <div class="valor">Modelo SaaS Anual</div>
    <div class="detalle">Comercialización como "Póliza de Continuidad ARCO+" por una fracción mínima (< 1 %) del costo de una sola multa leve de 5.000 UF.</div>
  </div>
</div>

<p style="margin-top:26px; font-size:22px; color:#fafaf9; font-weight:700;">
  Reemplazamos el triaje manual estático por un flujo ágil y dinámico que blinda a la empresa con la guardia baja y protege a sus clientes.
</p>

---

<!-- LÁMINA 10: REFERENCIAS Y ENLACES (FORMATO APA 7.ª EDICIÓN) -->
<div class="cintillo">
  <span><b>LEGALFACTORIA</b> · RESPALDO NORMATIVO, TÉCNICO Y DOCUMENTAL</span>
  <span class="reloj">LÁMINA 10 / 10 · REFERENCIAS APA 7</span>
</div>

## Referencias y Fuentes Acreditables (Formato APA 7.ª Edición)

<div class="apa-list">

<p>Biblioteca del Congreso Nacional de Chile. (2024). <i>Ley N.° 21.719: Regula la protección y el tratamiento de los datos personales y crea la Agencia de Protección de Datos Personales</i> (Plazos ARCO+ de 2 y 10 días hábiles; régimen sancionatorio de 5.000 a 10.000 UF). Ley Chile. <a href="https://www.bcn.cl/leychile/">https://www.bcn.cl/leychile/</a></p>

<p>Carrera, F., Castillo, J., & Equipo LegalFactorIA. (2026). <i>LegalFactorIA: Triage de solicitudes ARCO+ con IA y firma humana — Documentación técnica, modelo de amenazas y contrato de API</i> (<code>README.md</code>, <code>SECURITY.md</code>, <code>docs/entrega-final/CONTRATO_API.md</code> y suite <code>test_security_and_api.py</code>). Repositorio oficial del proyecto.</p>

<p>International Association of Privacy Professionals [IAPP] & Gartner. (2024). <i>Privacy Tech Vendor Report & Subject Rights Request (DSAR) Operational Benchmarks</i> (Métricas comparativas sobre costos y cuellos de botella en la gestión manual de derechos de titulares). <a href="https://iapp.org/resources/">https://iapp.org/resources/</a></p>

<p>Open Worldwide Application Security Project [OWASP]. (2025). <i>OWASP Top 10 for Large Language Model Applications</i> (Estándar de mitigación contra Prompt Injection LLM01 y manejo seguro de información sensible LLM06 implementado en <code>arco_service.py</code>). <a href="https://owasp.org/www-project-top-10-for-large-language-model-applications/">https://owasp.org/www-project-top-10-for-large-language-model-applications/</a></p>

<p>Servicio de Impuestos Internos de Chile [SII] & Banco Central de Chile. (2026). <i>Valores oficiales de la Unidad de Fomento (UF) y Unidad Tributaria Mensual (UTM) para conversión de sanciones administrativas</i>. <a href="https://www.sii.cl/valores_y_fechas/">https://www.sii.cl/valores_y_fechas/</a></p>

<p>Carey Abogados. (2023). <i>Las infracciones bajo el Proyecto de Ley de Protección de Datos</i>. Portal de Protección de Datos Carey. <a href="[https://protecciondedatos.carey.cl/las-infracciones-bajo-el-proyecto-de-ley-de-proteccion-de-datos/](https://protecciondedatos.carey.cl/las-infracciones-bajo-el-proyecto-de-ley-de-proteccion-de-datos/)">[https://protecciondedatos.carey.cl/las-infracciones-bajo-el-proyecto-de-ley-de-proteccion-de-datos/](https://protecciondedatos.carey.cl/las-infracciones-bajo-el-proyecto-de-ley-de-proteccion-de-datos/)</a></p>


</div>