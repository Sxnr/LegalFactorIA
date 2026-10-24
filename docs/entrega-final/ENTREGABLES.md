# Entregables SOHO · entrega final (viernes 23-10-2026, 23:59)

Estado: ✅ listo · 🟡 listo con pendientes · ⏳ por hacer. Actualizado el 23-10-2026.

| # | Entregable | Requisito | Estado | Ruta o enlace | Responsable |
|:--|:--|:--|:--|:--|:--|
| 1 | Prototipo funcional | URL o entorno demostrable | ✅ | <https://legal-factor-ia.vercel.app> (portal) · [`/admin`](https://legal-factor-ia.vercel.app/admin) (panel, pide token) · [`/api/estado`](https://legalfactoria-api.onrender.com/api/estado) (versión desplegada) | Francisco |
| 2 | Video demo | Máximo 5 minutos | ✅ | <https://www.youtube.com/watch?v=W9Up8VCWg7o> (2 min 29 s) · respaldo en el repo: [`docs/video/LegalFactorIA_demo.mp4`](../video/LegalFactorIA_demo.mp4) | Francisco |
| 3 | Deck de presentación | Máximo 10 láminas | ✅ | [`docs/presentacion_mvp.pdf`](../presentacion_mvp.pdf) (10 láminas). Sin cifras de tiempo y con el marco legal vigente (30 días corridos, multas en UTM); las versiones intermedias se retiraron del repo | Joaquín |
| 4 | Arquitectura técnica | Diagrama, modelos, APIs, datos y dependencias | ✅ | [`docs/ARQUITECTURA.md`](../ARQUITECTURA.md) | Francisco |
| 5 | Repositorio de código | README y licencias declaradas | ✅ | [README](../../README.md) · [LICENSE (MIT)](../../LICENSE) · §8 del README (uso de IA, licencias y equipo) | Francisco |
| 6 | Declaración de uso de IA | Modelos, prompts, datasets y supervisión humana | ✅ | [`ESTANDAR_SOHO.md`](../ESTANDAR_SOHO.md) §2 (2.1 IA en el producto · 2.2 IA en el desarrollo) | Francisco |
| 7 | Checklist responsable | Privacidad, seguridad, sesgo y accesibilidad | 🟡 | [`ESTANDAR_SOHO.md` §1](../ESTANDAR_SOHO.md) (privacidad fila 13 · seguridad [`SECURITY.md`](../../SECURITY.md) · sesgo fila 14 · accesibilidad fila 15). Sesgo: riesgo identificado, no medido; accesibilidad: solo lo verificable en el código, el resto "pendiente de verificación" | Francisco |
| 8 | Plan a 90 días | Hipótesis de piloto, dueño del problema y métricas | ✅ | [`ESTANDAR_SOHO.md` §4](../ESTANDAR_SOHO.md) (hipótesis, dueño del problema y métricas al inicio de §4; negocio en piloto y lanzamiento) · §5 mercado y competencia · §6 propuesta de valor y precio (hipótesis a validar en el piloto) | Francisco |

## Antes de entregar

- [x] Enlace del video en esta tabla y en el README.
- [x] Deck final (≤ 10 láminas) exportado a PDF y enlazado.
- [x] Merge de `feature/integracion-mvp` a `main` (PR #11).
- [x] Tags de entrega `revisión-final` y `revision-final` sobre `main`.
- [x] `curl https://legalfactoria-api.onrender.com/api/estado` responde con `"rama": "main"` (Render solo redespliega cuando cambia `backend/`).
