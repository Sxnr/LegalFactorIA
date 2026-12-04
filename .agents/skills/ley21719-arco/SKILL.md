---
name: ley21719-arco
description: Reglas de negocio y arquitectura en Python para clasificar solicitudes ARCO+ de la Ley 21.719 de Chile.
---
## Reglas obligatorias del proyecto LegalFactorIA
1. Todo el código de Python debe vivir únicamente dentro de la carpeta `backend/` sin modificar los archivos de React de la raíz.
2. Por regla estricta de datos del desafío, NUNCA usar datos reales; generar y procesar exclusivamente datasets sintéticos.
3. El clasificador de IA debe evaluar textos de ciudadanos bajo la Ley 21.719 y devolver siempre un esquema JSON validado con Pydantic con los campos: `tipo_derecho` (ACCESO, RECTIFICACION, CANCELACION, OPOSICION, PORTABILIDAD), `urgencia` (Alta, Media, Baja), `justificacion_urgencia`, `resumen_ia` y `borrador_resolucion`.
4. Toda respuesta debe incluir el campo `estado: "Pendiente de aprobación humana"` para garantizar el principio de humano en el loop.
5. Marco legal (Ley 19.628 modificada por la Ley 21.719, en plena vigencia desde el 1 de diciembre de 2026): plazo de respuesta de **30 días corridos** desde la fecha de ingreso, prorrogable una vez por otros 30 (art. 11); artículos: acceso 5, rectificación 6, cancelación o supresión 7, oposición 8, decisiones automatizadas 8 bis, bloqueo 8 ter, portabilidad 9; multas en **UTM** (art. 35: leves hasta 5.000, graves hasta 10.000, gravísimas hasta 20.000). No responder o responder fuera de plazo es leve (art. 34 bis); ceder sin consentimiento u obstaculizar derechos es grave (art. 34 ter); tratar o ceder a sabiendas datos sensibles es gravísima (art. 34 quáter). Nunca expresar multas en UF ni el plazo de respuesta en días hábiles. Detalle y fuente verificada en `AGENTS.md` §7.
6. La urgencia se asigna por riesgo para el titular (datos sensibles, menores de edad, fraude, comunicación a terceros sin consentimiento). Los plazos calculados (vencimiento, días restantes) los produce el código, nunca el LLM.