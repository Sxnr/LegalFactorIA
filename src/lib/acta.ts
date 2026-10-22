// Acta de resolución en texto plano: lo que el Oficial copia o descarga para
// enviarle al titular por el canal registrado. Solo existe tras la firma humana.

import { formatearFecha, formatearHora } from './formato';
import { evaluarRespuesta } from './plazo';
import type { Solicitud, TipoDerecho } from './types';

const DERECHOS: Record<TipoDerecho, string> = {
  acceso: 'Acceso',
  rectificacion: 'Rectificación',
  cancelacion: 'Cancelación o supresión',
  oposicion: 'Oposición',
  portabilidad: 'Portabilidad',
};

function fechaHora(iso: string | null | undefined): string {
  return iso ? `${formatearFecha(iso)} ${formatearHora(iso)} (hora de Chile)` : '—';
}

/** Nombre del archivo descargable: "acta-SOL-001.txt". */
export function nombreActa(solicitud: Solicitud): string {
  return `acta-${solicitud.id}.txt`;
}

/** Texto del acta de una solicitud aprobada (folio, plazo, resolución y sello). */
export function construirActa(solicitud: Solicitud): string {
  const derecho = solicitud.tipoDerecho
    ? `${DERECHOS[solicitud.tipoDerecho]} · ${solicitud.plazo?.articulo ?? 'Ley 19.628 (mod. Ley 21.719)'}`
    : 'Clasificado por el Oficial de Cumplimiento (sin triaje IA)';
  const respuesta = solicitud.plazo ? evaluarRespuesta(solicitud.plazo, solicitud.resueltoEn) : null;
  const cumplimiento = respuesta
    ? ` · respondida el ${formatearFecha(respuesta.respondidaEl)}, ${respuesta.dentroDePlazo ? 'dentro de plazo' : 'fuera de plazo'}`
    : '';
  const plazo = solicitud.plazo
    ? `${solicitud.plazo.diasCorridos} días corridos (${solicitud.plazo.articuloPlazo}); vencía el ${formatearFecha(solicitud.plazo.venceEl)}${cumplimiento}`
    : '30 días corridos desde el ingreso (art. 11)';
  const modalidad =
    solicitud.editadoPorOficial === true
      ? 'Redactada o editada por el Oficial sobre la propuesta de la IA'
      : solicitud.editadoPorOficial === false
        ? 'Propuesta de la IA aprobada sin edición'
        : '—';

  return [
    'ACTA DE RESOLUCIÓN · SOLICITUD ARCO+',
    'Ley 19.628 sobre protección de datos personales, modificada por la Ley 21.719',
    '',
    `Folio:              ${solicitud.id}`,
    `Recepción:          ${fechaHora(solicitud.createdAt)}`,
    `Firma del Oficial:  ${fechaHora(solicitud.resueltoEn)}`,
    `Derecho ejercido:   ${derecho}`,
    `Plazo legal:        ${plazo}`,
    `Modalidad:          ${modalidad}`,
    '',
    'RESOLUCIÓN',
    solicitud.borradorResolucion ?? '',
    '',
    'Aprobado por el Oficial de Cumplimiento — revisión humana obligatoria.',
    'La IA propuso un borrador; esta resolución la decidió una persona.',
    '',
  ].join('\n');
}
