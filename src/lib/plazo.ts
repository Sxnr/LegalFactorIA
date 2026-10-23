// Cumplimiento del plazo legal (art. 11) de una solicitud ya resuelta.
// `venceEl` es el último instante del plazo en hora de Chile (23:59:59 con su
// offset), así que comparar instantes equivale a comparar fechas chilenas.

import type { PlazoLegal } from './types';

export interface Respuesta {
  respondidaEl: string;  // ISO de la firma humana
  dentroDePlazo: boolean;
}

/** null si no hay fecha de firma válida (p. ej. datos antiguos sin `resueltoEn`). */
export function evaluarRespuesta(
  plazo: PlazoLegal,
  resueltoEn: string | null | undefined,
): Respuesta | null {
  if (!resueltoEn) return null;
  const firma = new Date(resueltoEn).getTime();
  const vence = new Date(plazo.venceEl).getTime();
  if (Number.isNaN(firma) || Number.isNaN(vence)) return null;
  return { respondidaEl: resueltoEn, dentroDePlazo: firma <= vence };
}
