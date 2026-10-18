---
name: ley21719-arco
description: Reglas de negocio y arquitectura en Python para clasificar solicitudes ARCO+ de la Ley 21.719 de Chile.
---
## Reglas obligatorias del proyecto LegalFactorIA
1. Todo el código de Python debe vivir únicamente dentro de la carpeta `backend/` sin modificar los archivos de React de la raíz.
2. Por regla estricta de datos del desafío, NUNCA usar datos reales; generar y procesar exclusivamente datasets sintéticos.
3. El clasificador de IA debe evaluar textos de ciudadanos bajo la Ley 21.719 y devolver siempre un esquema JSON validado con Pydantic con los campos: `tipo_derecho` (ACCESO, RECTIFICACION, CANCELACION, OPOSICION, PORTABILIDAD), `urgencia` (Alta, Media, Baja), `resumen_ia` y `borrador_resolucion`.
4. Toda respuesta debe incluir el campo `estado: "Pendiente de aprobación humana"` para garantizar el principio de humano en el loop.