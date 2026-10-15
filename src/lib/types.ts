// Contrato único de datos: la fuente de verdad de la aplicación.
// Si una vista necesita un campo nuevo, se agrega AQUÍ, nunca localmente.

export type TipoDerecho = 'acceso' | 'rectificacion' | 'cancelacion' | 'oposicion';

export type Urgencia = 'baja' | 'media' | 'alta';

export type Estado = 'pendiente' | 'aprobada' | 'rechazada';

export interface Solicitud {
  id: string;
  textoLibre: string;    // lo que escribió el ciudadano
  tipoDerecho: TipoDerecho; // clasificado por IA (luego)
  urgencia: Urgencia;
  resumen: string;
  estado: Estado;
  createdAt: string;     // ISO: "2026-10-15T14:30:00Z"
}
