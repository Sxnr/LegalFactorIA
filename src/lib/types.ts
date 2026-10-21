// Contrato único de datos: la fuente de verdad de la aplicación.
// Si una vista necesita un campo nuevo, se agrega AQUÍ, nunca localmente.

export type TipoDerecho =
  | 'acceso'
  | 'rectificacion'
  | 'cancelacion'
  | 'oposicion'
  | 'portabilidad';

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
  solicitante?: { nombre: string; rut: string }; // identificación (README §4); el backend puede omitirla
  borradorResolucion?: string; // propuesta jurídica de la IA (human-in-the-loop)
  // Explicabilidad: por qué la IA asignó esa prioridad (hechos del caso + multa en UTM).
  justificacionUrgencia?: string;
  // Minimización (Ley 21.719): tipos de PII (RUT/EMAIL/FONO) enmascarados
  // antes de enviar el texto al LLM. El texto original solo queda para el humano.
  piiProtegida?: string[];
}
