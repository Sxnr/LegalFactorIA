import type { PlazoLegal, Solicitud } from './types';

// Plazo fijo de ejemplo: en la API real lo calcula el backend en cada respuesta.
function plazoMock(articulo: string, venceEl: string, diasRestantes: number): PlazoLegal {
  return {
    diasCorridos: 30,
    articulo: `${articulo} Ley 19.628 (mod. Ley 21.719)`,
    articuloPlazo: 'Art. 11 Ley 19.628 (mod. Ley 21.719)',
    venceEl,
    diasRestantes,
    prorrogableDias: 30,
  };
}

// Datos falsos para desarrollar el panel sin backend. Todo es sintético:
// los RUT son de dígitos repetidos (claramente ficticios) y los textos siguen
// el marco legal de AGENTS.md §7 (30 días corridos, arts. 5-9, multas en UTM).
// Cumplen el MISMO contrato que luego cumplirá la respuesta real de la API,
// así cuando cambies a datos reales, la UI no se entera.
const BORRADOR_ACCESO =
  'Se acoge el derecho de acceso del titular (art. 5 de la Ley 19.628, modificada por la Ley 21.719). El responsable deberá informar, dentro del plazo de 30 días corridos desde el ingreso de la solicitud (art. 11), los datos personales que trata, su origen y los terceros a quienes los ha comunicado. Pendiente de revisión y aprobación por el área jurídica.';

const BORRADOR_CANCELACION =
  'Se acoge la solicitud de cancelación o supresión (art. 7 de la Ley 19.628, modificada por la Ley 21.719). El responsable eliminará la cuenta y los datos asociados dentro del plazo de 30 días corridos desde el ingreso de la solicitud (art. 11), salvo las obligaciones legales de conservación aplicables. Pendiente de revisión y aprobación por el área jurídica.';

export const solicitudesMock: Solicitud[] = [
  {
    id: 'SOL-001',
    textoLibre:
      'Quiero saber qué datos personales tiene de mí su banco y con quién los comparte.',
    tipoDerecho: 'acceso',
    urgencia: 'alta',
    justificacionUrgencia:
      'Prioridad Alta: el banco habría compartido los datos del titular con terceros sin su consentimiento (infracción grave, hasta 10.000 UTM).',
    resumen: 'Solicitud de acceso a datos personales y terceros receptores.',
    estado: 'pendiente',
    createdAt: '2026-09-24T12:15:00Z',
    solicitante: { nombre: 'Rodrigo Fuentes Salas', rut: '11.111.111-1' },
    borradorResolucion: BORRADOR_ACCESO,
    borradorOriginalIA: BORRADOR_ACCESO,
    resueltoEn: null,
    editadoPorOficial: null,
    triajeManual: false,
    plazo: plazoMock('Art. 5', '2026-10-24T23:59:59-03:00', 3),
    bitacora: [
      { evento: 'recibida', en: '2026-09-24T12:15:00Z' },
      { evento: 'triaje_ia', en: '2026-09-24T12:15:00Z', detalle: 'datos de prueba sin backend' },
    ],
  },
  {
    id: 'SOL-002',
    textoLibre:
      'Por favor eliminen mi cuenta, ya no quiero que conserven mi información.',
    tipoDerecho: 'cancelacion',
    urgencia: 'media',
    justificacionUrgencia:
      'Prioridad Media: el titular pide eliminar su cuenta y la información asociada, sin perjuicio inminente; no responder a tiempo sería infracción leve (hasta 5.000 UTM).',
    resumen: 'Solicitud de cancelación y eliminación de cuenta de usuario.',
    estado: 'pendiente',
    createdAt: '2026-09-29T19:40:00Z',
    solicitante: { nombre: 'Camila Torres Rojas', rut: '22.222.222-2' },
    borradorResolucion: BORRADOR_CANCELACION,
    borradorOriginalIA: BORRADOR_CANCELACION,
    resueltoEn: null,
    editadoPorOficial: null,
    triajeManual: false,
    plazo: plazoMock('Art. 7', '2026-10-29T23:59:59-03:00', 8),
    bitacora: [
      { evento: 'recibida', en: '2026-09-29T19:40:00Z' },
      { evento: 'triaje_ia', en: '2026-09-29T19:40:00Z', detalle: 'datos de prueba sin backend' },
    ],
  },
];
