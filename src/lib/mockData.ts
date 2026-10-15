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
    resumen: 'Solicitud de acceso a datos personales y terceros receptores.',
    estado: 'pendiente',
    createdAt: '2026-10-14T09:15:00Z',
  },
  {
    id: 'SOL-002',
    textoLibre:
      'Por favor eliminen mi cuenta, ya no quiero que conserven mi información.',
    tipoDerecho: 'cancelacion',
    urgencia: 'media',
    resumen: 'Solicitud de cancelación y eliminación de cuenta de usuario.',
    estado: 'pendiente',
    createdAt: '2026-10-15T16:40:00Z',
  },
];
