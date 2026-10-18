import type { Solicitud } from './types';

// Datos falsos para desarrollar el panel sin backend.
// Cumplen el MISMO contrato que luego cumplirá la respuesta real de la API,
// así cuando cambies a datos reales, la UI no se entera.
export const solicitudesMock: Solicitud[] = [
  {
    id: 'SOL-001',
    textoLibre:
      'Quiero saber qué datos personales tiene de mí su banco y con quién los comparte.',
    tipoDerecho: 'acceso',
    urgencia: 'alta',
    justificacionUrgencia:
      'Prioridad Alta: derecho de acceso con plazo de 2 días hábiles (art. 14) y posible compartición con terceros; exposición a multas de hasta 10.000 UF.',
    resumen: 'Solicitud de acceso a datos personales y terceros receptores.',
    estado: 'pendiente',
    createdAt: '2026-10-14T09:15:00Z',
    solicitante: { nombre: 'Rodrigo Fuentes Salas', rut: '14.582.331-7' },
    borradorResolucion:
      'ACCEDE el derecho de acceso ejercido por el solicitante. Ordénase al responsable entregar, dentro de 10 días hábiles, el detalle de los datos personales que trata y de los terceros receptores, por escrito al canal registrado en la solicitud (art. 12, Ley N.° 21.719).',
  },
  {
    id: 'SOL-002',
    textoLibre:
      'Por favor eliminen mi cuenta, ya no quiero que conserven mi información.',
    tipoDerecho: 'cancelacion',
    urgencia: 'media',
    justificacionUrgencia:
      'Prioridad Media: cancelación sin perjuicio inminente, sujeta al plazo general de 10 días hábiles (art. 16) para eliminar los datos asociados.',
    resumen: 'Solicitud de cancelación y eliminación de cuenta de usuario.',
    estado: 'pendiente',
    createdAt: '2026-10-15T16:40:00Z',
    solicitante: { nombre: 'Camila Torres Rojas', rut: '18.204.975-2' },
    borradorResolucion:
      'ACCEDE la cancelación solicitada. Ordénese la eliminación de la cuenta de usuario y de los datos asociados en un plazo máximo de 15 días hábiles, salvo las obligaciones legales de conservación que resulten aplicables (art. 15, Ley N.° 21.719).',
  },
];
