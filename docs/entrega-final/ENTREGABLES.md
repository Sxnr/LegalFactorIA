# Entregables SOHO · entrega final (viernes 23-10-2026, 23:59)

Estado: ✅ listo · 🟡 listo con pendientes · ⏳ por hacer. Actualizado el 23-10-2026.

| # | Entregable | Requisito | Estado | Ruta o enlace | Responsable |
|:--|:--|:--|:--|:--|:--|
| 1 | Prototipo funcional | URL o entorno demostrable | ✅ | <https://legal-factor-ia.vercel.app> (portal) · [`/admin`](https://legal-factor-ia.vercel.app/admin) (panel, pide token) · [`/api/estado`](https://legalfactoria-api.onrender.com/api/estado) (versión desplegada) | Francisco |
| 2 | Video demo | Máximo 5 minutos | ⏳ | _pendiente: enlace al video_ (dejar también en el README) | Francisco |
| 3 | Deck de presentación | Máximo 10 láminas | 🟡 | [`docs/presentacion_mvp.md`](../presentacion_mvp.md) · [PDF](../presentacion_mvp.pdf). Pendiente: quitar toda cifra de tiempo ("20 minutos", "5 segundos", horas ahorradas; decisión del equipo: tampoco en speech ni video), agregar la lámina de competencia y la cifra de mercado | Joaquín |
| 4 | Arquitectura técnica | Diagrama, modelos, APIs, datos y dependencias | ✅ | [`docs/ARQUITECTURA.md`](../ARQUITECTURA.md) | Francisco |
| 5 | Repositorio de código | README y licencias declaradas | ✅ | [README](../../README.md) · [LICENSE (MIT)](../../LICENSE) · §10 del README (uso de IA y licencias) | Francisco |
| 6 | Declaración de uso de IA | Modelos, prompts, datasets y supervisión humana | ✅ | [`ESTANDAR_SOHO.md` §2](../ESTANDAR_SOHO.md) | Francisco |
| 7 | Checklist responsable | Privacidad, seguridad, sesgo y accesibilidad | 🟡 | [`ESTANDAR_SOHO.md` §1](../ESTANDAR_SOHO.md) (privacidad fila 13 · seguridad [`SECURITY.md`](../../SECURITY.md) · sesgo fila 14 · accesibilidad fila 15). Sesgo: riesgo identificado, no medido; accesibilidad: solo lo verificable en el código, el resto "pendiente de verificación" | Francisco |
| 8 | Plan a 90 días | Hipótesis de piloto, dueño del problema y métricas | ✅ | [`ESTANDAR_SOHO.md` §4](../ESTANDAR_SOHO.md) (hipótesis, dueño del problema y métricas al inicio de §4; negocio en piloto y lanzamiento) · §5 mercado y competencia · §6 propuesta de valor y precio (hipótesis a validar en el piloto) | Francisco |

## Antes de entregar

- [ ] Enlace del video en esta tabla y en el README.
- [ ] Deck final (≤ 10 láminas) exportado a PDF y enlazado.
- [ ] Merge de `feature/integracion-mvp` a `main` y tag de entrega (cuando el equipo lo apruebe).
- [ ] `curl https://legalfactoria-api.onrender.com/api/estado` muestra el commit de la entrega.
