// Cliente HTTP de la API LegalFactorIA.
// Si el backend está apagado, GET de listado cae en mockData (nunca pantalla en blanco).
// Autenticación del Oficial (contrato §3): el token NUNCA vive en una variable
// VITE_* (quedaría en el bundle público). El Oficial lo ingresa en la pantalla
// de acceso de /admin; se guarda en sessionStorage (clave `admin_token`, solo
// la pestaña actual) y viaja en el header X-Admin-Token. Un 401 limpia el token
// y un 401/503 bloquea por completo el fallback a mocks.

import { solicitudesMock } from './mockData';
import type { Estado, Solicitud } from './types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

/** Clave de sessionStorage donde el Oficial guarda su token (pestaña actual). */
const CLAVE_TOKEN_ADMIN = 'admin_token';

/** Contrato §3: 401 = token ausente o incorrecto · 503 = backend sin ADMIN_TOKEN. */
export interface ErrorBloqueo {
  codigo: 401 | 503;
  mensaje: string;
}

type BloqueFrontend = Record<string, unknown>;

// ── Token del Oficial (sessionStorage, nunca VITE_* ni localStorage) ─────────

export function leerTokenAdmin(): string | null {
  try {
    return sessionStorage.getItem(CLAVE_TOKEN_ADMIN)?.trim() || null;
  } catch {
    return null; // sessionStorage bloqueado (modo privado estricto): fail-closed.
  }
}

export function guardarTokenAdmin(token: string): void {
  try {
    sessionStorage.setItem(CLAVE_TOKEN_ADMIN, token.trim());
  } catch {
    // Sin persistencia el panel queda bloqueado: el listado devolverá 401.
  }
}

export function borrarTokenAdmin(): void {
  try {
    sessionStorage.removeItem(CLAVE_TOKEN_ADMIN);
  } catch {
    // Idem: si no se puede borrar, el siguiente 401 volverá a pedir el token.
  }
}

/** Cabeceras para endpoints de Oficial; null si la pestaña no tiene token. */
function cabecerasAdmin(): Record<string, string> | null {
  const token = leerTokenAdmin();
  return token ? { 'X-Admin-Token': token } : null;
}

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

async function leerError(respuesta: Response, porDefecto?: string): Promise<string> {
  try {
    const cuerpo = (await respuesta.json()) as { detail?: unknown };
    if (typeof cuerpo.detail === 'string') return cuerpo.detail;
    if (cuerpo.detail !== undefined) return JSON.stringify(cuerpo.detail);
  } catch {
    // Sin cuerpo JSON legible: se usa el mensaje por defecto si existe.
  }
  return porDefecto ?? `Error HTTP ${respuesta.status}`;
}

/**
 * Lista las solicitudes del panel de Oficial.
 * - Sin token en la pestaña → bloqueo 401 (sin llamada a la red).
 * - 401 del backend → limpia el token y bloquea; 503 → bloquea (fail-closed).
 * - Solo un fallo distinto a 401/503 (p. ej. backend apagado) cae en los mocks.
 */
export async function listarSolicitudes(): Promise<{
  solicitudes: Solicitud[];
  fuente: 'api' | 'mock' | null;
  error: ErrorBloqueo | null;
}> {
  const cabeceras = cabecerasAdmin();
  if (!cabeceras) {
    return {
      solicitudes: [],
      fuente: null,
      error: {
        codigo: 401,
        mensaje: 'Ingresa el token del oficial para acceder a la bandeja.',
      },
    };
  }

  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_BASE}/api/solicitudes`, { headers: cabeceras });
  } catch {
    // Backend apagado (no es un problema de autorización): demo con mocks.
    return { solicitudes: solicitudesMock, fuente: 'mock', error: null };
  }

  if (respuesta.status === 401) {
    borrarTokenAdmin(); // token rechazado: exige reingreso en la pantalla de acceso.
    return {
      solicitudes: [],
      fuente: null,
      error: {
        codigo: 401,
        mensaje: await leerError(
          respuesta,
          'Acceso denegado: el token del oficial fue rechazado.',
        ),
      },
    };
  }

  if (respuesta.status === 503) {
    return {
      solicitudes: [],
      fuente: null,
      error: {
        codigo: 503,
        mensaje: await leerError(
          respuesta,
          'Servidor no disponible: el backend no tiene ADMIN_TOKEN configurado.',
        ),
      },
    };
  }

  if (!respuesta.ok) {
    return { solicitudes: solicitudesMock, fuente: 'mock', error: null };
  }
  const datos = (await respuesta.json()) as BloqueFrontend[];
  return { solicitudes: datos.map(aSolicitud), fuente: 'api', error: null };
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

/** Cambia el estado (human-in-the-loop) de una solicitud, con token del Oficial. */
export async function cambiarEstado(
  id: string,
  estado: Estado,
): Promise<Solicitud> {
  const cabeceras = cabecerasAdmin();
  if (!cabeceras) {
    borrarTokenAdmin();
    throw new Error('Acceso denegado: falta el token del oficial en esta pestaña.');
  }
  const respuesta = await fetch(`${API_BASE}/api/solicitudes/${id}/estado`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...cabeceras },
    body: JSON.stringify({ estado }),
  });
  if (respuesta.status === 401) {
    borrarTokenAdmin();
    throw new Error(
      `Acceso denegado: ${await leerError(respuesta, 'token del oficial rechazado.')}`,
    );
  }
  if (respuesta.status === 503) {
    throw new Error(
      `Servidor no disponible: ${await leerError(
        respuesta,
        'el backend no tiene ADMIN_TOKEN configurado.',
      )}`,
    );
  }
  if (!respuesta.ok) throw new Error(await leerError(respuesta));
  const cuerpo = (await respuesta.json()) as BloqueFrontend;
  return aSolicitud(cuerpo);
}
