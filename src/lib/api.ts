// Cliente HTTP de la API LegalFactorIA.
// Backend sin respuesta: en desarrollo, el listado cae en mockData para trabajar
// sin API; en producción nunca se muestran datos de prueba: la UI informa que se
// está conectando (Render gratuito tarda hasta ~1 min en despertar) y reintenta.
// Autenticación del Oficial (contrato §3): el token NUNCA vive en una variable
// VITE_* (quedaría en el bundle público). El Oficial lo ingresa en la pantalla
// de acceso de /admin; se guarda en sessionStorage (clave `admin_token`, solo
// la pestaña actual) y viaja en el header X-Admin-Token. Un 401 limpia el token
// y un 401/503 bloquea por completo el fallback a mocks.

import { solicitudesMock } from './mockData';
import type {
  Estado,
  EventoBitacora,
  PlazoLegal,
  Solicitud,
  TipoDerecho,
} from './types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

/** Datos de prueba solo en desarrollo (`vite dev`), nunca en el build de producción. */
const USAR_DATOS_PRUEBA = import.meta.env.DEV;

/** Espera máxima a que el servidor despierte y cada cuánto se reintenta. */
export const ESPERA_ARRANQUE_MS = 90_000;
export const INTERVALO_REINTENTO_MS = 5_000;
const TIMEOUT_CONSULTA_MS = 10_000; // GET (salud y bandeja)
const TIMEOUT_ANALISIS_MS = 40_000; // POST: el backend responde en ≤ ~25 s

/**
 * Por qué no hubo respuesta: `red` = el navegador rechazó la petición al tiro
 * (sin red o un bloqueador como Brave); `tiempo` = se agotó el tiempo límite
 * (la petición pudo llegar); `arranque` = el hosting respondió que aún no está listo.
 */
export type MotivoConexion = 'red' | 'tiempo' | 'arranque';

/** El servidor no respondió (caído, despertando o sin red); no es un error de la solicitud. */
export class ErrorConexion extends Error {
  readonly motivo: MotivoConexion;
  constructor(motivo: MotivoConexion, mensaje = 'No hay conexión con el servidor.') {
    super(mensaje);
    this.name = 'ErrorConexion';
    this.motivo = motivo;
  }
}

// 502/504 los devuelve el proxy del hosting mientras el servicio arranca.
const ESTADOS_DE_ARRANQUE = [502, 504];
const TIMEOUT_OFICIAL_MS = 15_000; // PATCH y reset

/**
 * ¿Es el 503 de NUESTRO backend? Siempre trae JSON con `detail` (contrato §3:
 * falta ADMIN_TOKEN). El proxy de Render responde 503 sin ese JSON al despertar.
 */
async function es503DelBackend(respuesta: Response): Promise<boolean> {
  try {
    const cuerpo = (await respuesta.clone().json()) as { detail?: unknown };
    return typeof cuerpo.detail === 'string';
  } catch {
    return false;
  }
}

/**
 * fetch con tiempo límite. Cuentan como falla de conexión (el servidor no está
 * listo): sin respuesta, 502/504 y un 503 que no viene de nuestro backend.
 */
async function pedir(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  let respuesta: Response;
  try {
    respuesta = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  } catch (exc) {
    const porTiempo = exc instanceof DOMException && exc.name === 'TimeoutError';
    throw new ErrorConexion(porTiempo ? 'tiempo' : 'red');
  }
  if (ESTADOS_DE_ARRANQUE.includes(respuesta.status)) throw new ErrorConexion('arranque');
  if (respuesta.status === 503 && !(await es503DelBackend(respuesta))) {
    throw new ErrorConexion('arranque');
  }
  return respuesta;
}

type Disponibilidad = 'ok' | MotivoConexion;

/**
 * ¿Responde el servidor ahora? Usa /api/estado y no /health: Brave y otros
 * bloqueadores de anuncios bloquean las URL que terminan en /health.
 */
async function consultarServidor(): Promise<Disponibilidad> {
  try {
    const respuesta = await pedir(`${API_BASE}/api/estado`, {}, TIMEOUT_CONSULTA_MS);
    return respuesta.ok ? 'ok' : 'arranque';
  } catch (exc) {
    return exc instanceof ErrorConexion ? exc.motivo : 'red';
  }
}

/** Ping sin esperar respuesta: despierta el backend apenas se abre la página. */
export function despertarServidor(): void {
  void consultarServidor();
}

/**
 * Espera a que el servidor responda, reintentando cada 5 s hasta ~90 s.
 * `alEsperar` se llama solo si el primer intento falla (para mostrar el aviso).
 * - `listo`: respondió.
 * - `rechazado`: el navegador rechazó la primera consulta al tiro (bloqueador o
 *   sin red); no tiene sentido esperar: quien llama intenta la petición real.
 * - `agotado`: no respondió en ~90 s.
 */
export async function esperarServidor(
  alEsperar: () => void,
  senal?: AbortSignal,
): Promise<'listo' | 'rechazado' | 'agotado'> {
  const inicio = Date.now();
  const primera = await consultarServidor();
  if (primera === 'ok') return 'listo';
  if (primera === 'red') return 'rechazado';
  alEsperar();
  while (Date.now() - inicio < ESPERA_ARRANQUE_MS) {
    await new Promise((fin) => setTimeout(fin, INTERVALO_REINTENTO_MS));
    if (senal?.aborted) return 'agotado';
    if ((await consultarServidor()) === 'ok') return 'listo';
  }
  return 'agotado';
}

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
  const texto = (camel: string, raiz?: string): string | undefined => {
    const valor = bloque[camel] ?? (raiz ? datos[raiz] : undefined);
    return typeof valor === 'string' ? valor : undefined;
  };
  // null explícito del backend (p. ej. resueltoEn de una pendiente) se conserva.
  const textoONulo = (campo: string): string | null | undefined => {
    const valor = bloque[campo];
    return typeof valor === 'string' || valor === null ? valor : undefined;
  };
  const tipo = bloque.tipoDerecho ?? datos.tipo_derecho;
  const editado = bloque.editadoPorOficial;
  return {
    id: String(bloque.id ?? datos.id ?? ''),
    textoLibre: String(bloque.textoLibre ?? datos.texto_ciudadano ?? ''),
    tipoDerecho: typeof tipo === 'string' ? (tipo as TipoDerecho) : null,
    urgencia: (bloque.urgencia ?? datos.urgencia) as Solicitud['urgencia'],
    justificacionUrgencia: texto('justificacionUrgencia', 'justificacion_urgencia'),
    resumen: String(bloque.resumen ?? datos.resumen_ia ?? ''),
    estado: (bloque.estado as Estado) ?? 'pendiente',
    createdAt: String(bloque.createdAt ?? datos.createdAt ?? ''),
    borradorResolucion: texto('borradorResolucion', 'borrador_resolucion'),
    piiProtegida: Array.isArray(bloque.piiProtegida ?? datos.pii_protegida)
      ? (bloque.piiProtegida ?? datos.pii_protegida) as string[]
      : undefined,
    resueltoEn: textoONulo('resueltoEn'),
    borradorOriginalIA: textoONulo('borradorOriginalIA'),
    editadoPorOficial: typeof editado === 'boolean' || editado === null ? editado : undefined,
    plazo: esPlazo(bloque.plazo) ? bloque.plazo : undefined,
    bitacora: Array.isArray(bloque.bitacora)
      ? (bloque.bitacora as EventoBitacora[])
      : undefined,
    triajeManual: Boolean(bloque.triajeManual ?? datos.triaje_manual),
    motivoTriajeManual: textoONulo('motivoTriajeManual'),
  };
}

function esPlazo(valor: unknown): valor is PlazoLegal {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    typeof (valor as PlazoLegal).diasRestantes === 'number' &&
    typeof (valor as PlazoLegal).venceEl === 'string'
  );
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
  sinConexion?: boolean; // producción: el servidor no respondió; la UI reintenta
}> {
  const cabeceras = cabecerasAdmin();
  if (!cabeceras) {
    return {
      solicitudes: [],
      fuente: null,
      // Sin mensaje: aún no hubo rechazo; la pantalla de acceso ya explica qué pedir.
      error: { codigo: 401, mensaje: '' },
    };
  }

  // Backend sin respuesta (no es un problema de autorización).
  const sinRespuesta = () =>
    USAR_DATOS_PRUEBA
      ? { solicitudes: solicitudesMock, fuente: 'mock' as const, error: null }
      : { solicitudes: [], fuente: null, error: null, sinConexion: true };

  let respuesta: Response;
  try {
    respuesta = await pedir(`${API_BASE}/api/solicitudes`, { headers: cabeceras }, TIMEOUT_CONSULTA_MS);
  } catch {
    return sinRespuesta();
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

  if (!respuesta.ok) return sinRespuesta();
  const datos = (await respuesta.json()) as BloqueFrontend[];
  return { solicitudes: datos.map(aSolicitud), fuente: 'api', error: null };
}

/**
 * Envía un texto libre al clasificador y devuelve la solicitud creada.
 * Lanza `ErrorConexion` si el servidor no respondió. No se reintenta solo: si
 * la petición llegó, un reintento automático duplicaría la solicitud.
 */
export async function analizarSolicitud(texto: string): Promise<Solicitud> {
  const respuesta = await pedir(
    `${API_BASE}/api/analizar-arco`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texto }),
    },
    TIMEOUT_ANALISIS_MS,
  );
  if (!respuesta.ok) throw new Error(await leerError(respuesta));
  const cuerpo = (await respuesta.json()) as BloqueFrontend;
  return aSolicitud(cuerpo);
}

/**
 * Cambia el estado (human-in-the-loop) de una solicitud, con token del Oficial.
 * `borrador` (contrato §2) solo viaja al aprobar y solo si el Oficial lo editó.
 */
export async function cambiarEstado(
  id: string,
  estado: Estado,
  borrador?: string,
): Promise<Solicitud> {
  const cabeceras = cabecerasAdmin();
  if (!cabeceras) {
    borrarTokenAdmin();
    throw new Error('Acceso denegado: falta el token del oficial en esta pestaña.');
  }
  const respuesta = await pedir(
    `${API_BASE}/api/solicitudes/${id}/estado`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...cabeceras },
      body: JSON.stringify(
        estado === 'aprobada' && borrador !== undefined
          ? { estado, borrador_resolucion: borrador }
          : { estado },
      ),
    },
    TIMEOUT_OFICIAL_MS,
  );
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

/** Resultado de reiniciar la demo: `no-disponible` si el backend no tiene DEMO_MODE (404). */
export type ResultadoReinicio = 'ok' | 'no-disponible';

/** Contrato §4: re-siembra SOL-001..003. 401/503/429 se informan como error. */
export async function reiniciarDemo(): Promise<ResultadoReinicio> {
  const cabeceras = cabecerasAdmin();
  if (!cabeceras) {
    throw new Error('Acceso denegado: falta el token del oficial en esta pestaña.');
  }
  const respuesta = await pedir(
    `${API_BASE}/api/demo/reset`,
    { method: 'POST', headers: cabeceras },
    TIMEOUT_OFICIAL_MS,
  );
  if (respuesta.status === 404) return 'no-disponible';
  if (respuesta.status === 401) {
    borrarTokenAdmin();
    throw new Error(
      `Acceso denegado: ${await leerError(respuesta, 'token del oficial rechazado.')}`,
    );
  }
  if (!respuesta.ok) throw new Error(await leerError(respuesta));
  return 'ok';
}
