// Cliente HTTP de la API LegalFactorIA.
// Si el backend está apagado, GET de listado cae en mockData (nunca pantalla en blanco).

import { solicitudesMock } from './mockData';
import type { Estado, Solicitud } from './types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

type BloqueFrontend = Record<string, unknown>;

/**
 * Normaliza la forma del backend: `GET /api/solicitudes` devuelve objetos
 * completos (`tipo_derecho`, `resumen_ia`, …) con el bloque camelCase anidado
 * en `frontend`; POST/PATCH pueden traer el objeto raíz o el bloque suelto.
 */
function aSolicitud(datos: BloqueFrontend): Solicitud {
  const anidado = datos.frontend;
  const bloque = (
    anidado && typeof anidado === 'object' ? anidado : datos
  ) as BloqueFrontend;
  return {
    id: String(bloque.id ?? datos.id ?? ''),
    textoLibre: String(bloque.textoLibre ?? datos.texto_ciudadano ?? ''),
    tipoDerecho: (bloque.tipoDerecho ?? datos.tipo_derecho) as Solicitud['tipoDerecho'],
    urgencia: (bloque.urgencia ?? datos.urgencia) as Solicitud['urgencia'],
    justificacionUrgencia:
      typeof (bloque.justificacionUrgencia ?? datos.justificacion_urgencia) === 'string'
        ? (bloque.justificacionUrgencia ?? datos.justificacion_urgencia) as string
        : undefined,
    resumen: String(bloque.resumen ?? datos.resumen_ia ?? ''),
    estado: (bloque.estado as Estado) ?? 'pendiente',
    createdAt: String(bloque.createdAt ?? datos.createdAt ?? ''),
    borradorResolucion:
      typeof (bloque.borradorResolucion ?? datos.borrador_resolucion) === 'string'
        ? (bloque.borradorResolucion ?? datos.borrador_resolucion) as string
        : undefined,
    piiProtegida: Array.isArray(bloque.piiProtegida ?? datos.pii_protegida)
      ? (bloque.piiProtegida ?? datos.pii_protegida) as string[]
      : undefined,
  };
}

async function leerError(respuesta: Response): Promise<string> {
  try {
    const cuerpo = (await respuesta.json()) as { detail?: unknown };
    if (typeof cuerpo.detail === 'string') return cuerpo.detail;
    return JSON.stringify(cuerpo.detail ?? cuerpo);
  } catch {
    return `Error HTTP ${respuesta.status}`;
  }
}

/** Lista las solicitudes; si la API falla, usa los datos mock de demostración. */
export async function listarSolicitudes(): Promise<{
  solicitudes: Solicitud[];
  fuente: 'api' | 'mock';
}> {
  try {
    const respuesta = await fetch(`${API_BASE}/api/solicitudes`);
    if (!respuesta.ok) throw new Error(await leerError(respuesta));
    const datos = (await respuesta.json()) as BloqueFrontend[];
    return { solicitudes: datos.map(aSolicitud), fuente: 'api' };
  } catch {
    return { solicitudes: solicitudesMock, fuente: 'mock' };
  }
}

/** Envía un texto libre al clasificador y devuelve la solicitud creada. */
export async function analizarSolicitud(texto: string): Promise<Solicitud> {
  const respuesta = await fetch(`${API_BASE}/api/analizar-arco`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ texto }),
  });
  if (!respuesta.ok) throw new Error(await leerError(respuesta));
  const cuerpo = (await respuesta.json()) as BloqueFrontend;
  return aSolicitud(cuerpo);
}

/** Cambia el estado (human-in-the-loop) de una solicitud. */
export async function cambiarEstado(
  id: string,
  estado: Estado,
): Promise<Solicitud> {
  const respuesta = await fetch(`${API_BASE}/api/solicitudes/${id}/estado`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ estado }),
  });
  if (!respuesta.ok) throw new Error(await leerError(respuesta));
  const cuerpo = (await respuesta.json()) as BloqueFrontend;
  return aSolicitud(cuerpo);
}
