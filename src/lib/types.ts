// Contrato único de datos: la fuente de verdad de la aplicación.
// Si una vista necesita un campo nuevo, se agrega AQUÍ, nunca localmente.
// Espejo de docs/entrega-final/CONTRATO_API.md §1 (bloque `frontend` del backend).

export type TipoDerecho =
  | 'acceso'
  | 'rectificacion'
  | 'cancelacion'
  | 'oposicion'
  | 'portabilidad';

export type Urgencia = 'baja' | 'media' | 'alta';

export type Estado = 'pendiente' | 'aprobada' | 'rechazada';

/** Plazo legal calculado por el backend en hora de Chile (contrato §1). */
export interface PlazoLegal {
  diasCorridos: number;    // 30
  articulo: string;        // "Art. 5 Ley 19.628 (mod. Ley 21.719)" según el derecho
  articuloPlazo: string;   // "Art. 11 Ley 19.628 (mod. Ley 21.719)"
  venceEl: string;         // ISO con offset de Chile, 23:59:59 del último día
  diasRestantes: number;   // autoritativo del backend; negativo si venció
  prorrogableDias: number; // 30
}

export type EventoBitacoraTipo =
  | 'recibida'
  | 'pii_enmascarada'
  | 'triaje_ia'
  | 'triaje_manual'
  | 'aprobada'
  | 'rechazada'
  | 'reabierta';

export interface EventoBitacora {
  evento: EventoBitacoraTipo;
  en: string;               // ISO UTC
  detalle?: string | null;  // p. ej. "RUT · EMAIL", el modelo, "Editada por Oficial"
}

export interface Solicitud {
  id: string;
  textoLibre: string;    // lo que escribió el ciudadano
  tipoDerecho: TipoDerecho | null; // null solo con triajeManual: lo clasifica el Oficial
  urgencia: Urgencia;
  resumen: string;
  estado: Estado;
  createdAt: string;     // ISO: "2026-10-15T14:30:00Z" (fecha de recepción)
  solicitante?: { nombre: string; rut: string }; // identificación (README §4); el backend puede omitirla
  borradorResolucion?: string; // borrador VIGENTE (de la IA o editado por el Oficial)
  // Explicabilidad: por qué la IA asignó esa prioridad (hechos del caso + multa en UTM).
  justificacionUrgencia?: string;
  // Minimización (Ley 21.719): tipos de PII (RUT/EMAIL/FONO) enmascarados
  // antes de enviar el texto al LLM. El texto original solo queda para el humano.
  piiProtegida?: string[];
  resueltoEn?: string | null;          // firma humana; null si pendiente
  borradorOriginalIA?: string | null;  // texto de la IA, inmutable; null en triaje manual
  editadoPorOficial?: boolean | null;  // null si pendiente
  plazo?: PlazoLegal;
  bitacora?: EventoBitacora[];         // orden cronológico
  triajeManual?: boolean;              // la IA no respondió: el Oficial clasifica y redacta
  motivoTriajeManual?: string | null;  // tipo de error, solo para el Oficial
}
