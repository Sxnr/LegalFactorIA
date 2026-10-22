// Sala "panel administrativo": human-in-the-loop sobre las solicitudes IA.
// La lógica de datos no cambia; la lectura pasa a tabla de expedientes.

import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, ServerCrash, ShieldCheck, Unplug } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  ESPERA_ARRANQUE_MS,
  INTERVALO_REINTENTO_MS,
  cambiarEstado,
  despertarServidor,
  listarSolicitudes,
  reiniciarDemo,
  type ErrorBloqueo,
} from '@/lib/api';
import { PantallaAcceso } from '@/components/admin/PantallaAcceso';
import { SolicitudTable } from '@/components/admin/SolicitudTable';
import type { Estado, Solicitud } from '@/lib/types';

type Aviso = { tipo: 'ok' | 'error'; mensaje: string };

// Producción: si el backend no responde se reintenta solo (Render gratuito tarda
// hasta ~1 min en despertar); pasado el plazo, queda el botón "Reintentar".
type Conexion = 'ok' | 'conectando' | 'sin-conexion';

// Los chips de resumen son también filtros de la bandeja.
type Filtro = 'todas' | 'pendientes' | 'alta' | 'aprobadas';

const FILTROS: Record<Exclude<Filtro, 'todas'>, (s: Solicitud) => boolean> = {
  pendientes: (s) => s.estado === 'pendiente',
  alta: (s) => s.estado === 'pendiente' && s.urgencia === 'alta',
  aprobadas: (s) => s.estado === 'aprobada',
};

// El reset solo se ofrece si el front se construyó para la demo; si el backend
// responde 404 (DEMO_MODE apagado), el botón desaparece.
const DEMO_HABILITADA = import.meta.env.VITE_DEMO_MODE === 'true';

const MENSAJE_OK: Record<Estado, string> = {
  aprobada: 'resolución aprobada y registrada.',
  rechazada: 'solicitud rechazada.',
  pendiente: 'devuelta a la cola de revisión.',
};

export default function DashboardPage() {
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
  const [fuente, setFuente] = useState<'api' | 'mock' | null>(null);
  // Bloqueo de seguridad (contrato §3): 401 token ausente/incorrecto · 503 backend
  // sin ADMIN_TOKEN. Mientras exista, la bandeja queda vacía y sin mocks.
  const [bloqueo, setBloqueo] = useState<ErrorBloqueo | null>(null);
  const [cargandoLista, setCargandoLista] = useState(true);
  const [enAccion, setEnAccion] = useState<string | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [demoDisponible, setDemoDisponible] = useState(DEMO_HABILITADA);
  const [reiniciando, setReiniciando] = useState(false);
  const [conexion, setConexion] = useState<Conexion>('ok');
  const [intentos, setIntentos] = useState(0);
  const inicioEspera = useRef<number | null>(null);

  const recargar = useCallback(async () => {
    setCargandoLista(true);
    const {
      solicitudes: lista,
      fuente: origen,
      error,
      sinConexion,
    } = await listarSolicitudes();
    setSolicitudes(error ? [] : lista);
    setFuente(origen);
    setBloqueo(error);
    setCargandoLista(false);
    if (sinConexion) {
      inicioEspera.current ??= Date.now();
      const dentroDelPlazo = Date.now() - inicioEspera.current < ESPERA_ARRANQUE_MS;
      setConexion(dentroDelPlazo ? 'conectando' : 'sin-conexion');
      setIntentos((n) => n + 1);
    } else {
      inicioEspera.current = null;
      setConexion('ok');
      setIntentos(0);
    }
  }, []);

  useEffect(() => {
    despertarServidor();
    void recargar();
  }, [recargar]);

  // Reintento automático: cada intento fallido agenda el siguiente.
  useEffect(() => {
    if (conexion !== 'conectando') return;
    const temporizador = window.setTimeout(() => void recargar(), INTERVALO_REINTENTO_MS);
    return () => window.clearTimeout(temporizador);
  }, [conexion, intentos, recargar]);

  const reintentarConexion = useCallback(() => {
    inicioEspera.current = null;
    setIntentos(0);
    void recargar();
  }, [recargar]);

  // Tras ingresar el token: limpia el bloqueo y re-valida contra la API.
  const trasAcceso = useCallback(() => {
    setBloqueo(null);
    void recargar();
  }, [recargar]);

  async function aplicar(id: string, estado: Estado, borrador?: string) {
    if (enAccion) return;
    setEnAccion(id);
    setAviso(null);
    try {
      const actualizada = await cambiarEstado(id, estado, borrador);
      setSolicitudes((previa) =>
        previa.map((s) => (s.id === id ? actualizada : s)),
      );
      // Contrato §2: el backend decide si hubo edición respecto del texto de la IA.
      const modalidad =
        estado === 'aprobada' && typeof actualizada.editadoPorOficial === 'boolean'
          ? actualizada.editadoPorOficial
            ? ' Aprobada con edición del Oficial.'
            : ' Aprobada sin edición.'
          : '';
      setAviso({ tipo: 'ok', mensaje: `${id}: ${MENSAJE_OK[estado]}${modalidad}` });
    } catch (exc) {
      const mensaje = exc instanceof Error ? exc.message : 'Error inesperado.';
      setAviso({ tipo: 'error', mensaje: `No se pudo actualizar ${id}: ${mensaje}` });
      // Re sincroniza con el backend si la actualización local no ocurrió.
      void recargar();
    } finally {
      setEnAccion(null);
    }
  }

  async function reiniciar() {
    if (reiniciando || enAccion) return;
    const confirmado = window.confirm(
      '¿Reiniciar la demo? Se borran las solicitudes y vuelven las 3 de ejemplo.',
    );
    if (!confirmado) return;
    setReiniciando(true);
    setAviso(null);
    try {
      if ((await reiniciarDemo()) === 'no-disponible') {
        setDemoDisponible(false);
        setAviso({ tipo: 'error', mensaje: 'Este servidor no tiene habilitada la demo.' });
        return;
      }
      setFiltro('todas');
      await recargar();
      setAviso({ tipo: 'ok', mensaje: 'Demo reiniciada: 3 solicitudes de ejemplo.' });
    } catch (exc) {
      const mensaje = exc instanceof Error ? exc.message : 'Error inesperado.';
      setAviso({ tipo: 'error', mensaje: `No se pudo reiniciar la demo: ${mensaje}` });
      void recargar();
    } finally {
      setReiniciando(false);
    }
  }

  const pendientes = solicitudes.filter(FILTROS.pendientes).length;
  const altasPendientes = solicitudes.filter(FILTROS.alta).length;
  const aprobadas = solicitudes.filter(FILTROS.aprobadas).length;
  const visibles = filtro === 'todas' ? solicitudes : solicitudes.filter(FILTROS[filtro]);
  // Métrica de calidad de la IA: aprobadas cuyo texto final es el de la IA.
  const evaluadas = solicitudes.filter(
    (s) => s.estado === 'aprobada' && typeof s.editadoPorOficial === 'boolean',
  );
  const sinEdicion = evaluadas.filter((s) => s.editadoPorOficial === false).length;
  const alternar = (destino: Filtro) =>
    setFiltro((actual) => (actual === destino ? 'todas' : destino));

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-stone-500">
            Oficina de cumplimiento
          </p>
          <h1 className="font-heading text-2xl font-semibold text-stone-900">
            Panel de aprobación
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-stone-600">
            Humano en el loop: la IA propone, una persona decide. Toda resolución
            requiere aprobación explícita.
          </p>
        </div>
        {demoDisponible && fuente === 'api' && !bloqueo && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={reiniciar}
            disabled={reiniciando || enAccion !== null}
            aria-busy={reiniciando}
            className="font-mono text-[11px] uppercase tracking-wide text-stone-500 hover:text-stone-900"
          >
            <RotateCcw aria-hidden="true" className={reiniciando ? 'animate-spin' : ''} />
            Reiniciar demo
          </Button>
        )}
      </header>

      <SelloSeguridad />

      {conexion !== 'ok' ? (
        <PanelConectando
          agotado={conexion === 'sin-conexion'}
          cargando={cargandoLista}
          onReintentar={reintentarConexion}
        />
      ) : bloqueo ? (
        bloqueo.codigo === 401 ? (
          <div className="mt-5">
            <PantallaAcceso mensajeError={bloqueo.mensaje} onAcceso={trasAcceso} />
          </div>
        ) : (
          <PanelServidorNoDisponible
            mensaje={bloqueo.mensaje}
            onReintentar={recargar}
          />
        )
      ) : (
        <>
          <section
            aria-label="Resumen y filtros de la bandeja"
            className="mt-5 mb-5 flex flex-wrap items-center gap-2"
          >
            <ChipResumen
              valor={pendientes}
              etiqueta="Pendientes"
              activo={filtro === 'pendientes'}
              onClick={() => alternar('pendientes')}
            />
            <ChipResumen
              valor={altasPendientes}
              etiqueta="Alta urgencia"
              activo={filtro === 'alta'}
              onClick={() => alternar('alta')}
            />
            <ChipResumen
              valor={aprobadas}
              etiqueta="Aprobadas"
              activo={filtro === 'aprobadas'}
              onClick={() => alternar('aprobadas')}
            />
            {filtro !== 'todas' && (
              <button
                type="button"
                onClick={() => setFiltro('todas')}
                className="font-mono text-[11px] uppercase tracking-wide text-stone-500 underline underline-offset-4 hover:text-stone-900"
              >
                Ver todas
              </button>
            )}
            <p
              className="ml-auto font-mono text-[11px] uppercase tracking-[0.12em] text-stone-500"
              title="De las resoluciones aprobadas, cuántas firmó el Oficial tal como las propuso la IA."
            >
              Aprobadas sin edición{' '}
              <span className="text-sm font-bold tabular-nums text-stone-900">
                {evaluadas.length > 0
                  ? `${Math.round((sinEdicion / evaluadas.length) * 100)} %`
                  : '—'}
              </span>
              {evaluadas.length > 0 && (
                <span className="tabular-nums normal-case tracking-normal">
                  {' '}
                  · {sinEdicion} de {evaluadas.length}
                </span>
              )}
            </p>
          </section>

          <ImpactoNegocio total={solicitudes.length} />

          {fuente === 'mock' && import.meta.env.DEV && (
            <p
              role="status"
              className="mb-4 border border-stone-300 border-l-4 border-l-stone-900 bg-white px-4 py-3 text-sm text-stone-700"
            >
              Desarrollo: backend no disponible, mostrando datos de prueba. Arranca la API
              con <code className="font-mono text-xs">uvicorn main:app</code> desde{' '}
              <code className="font-mono text-xs">backend/</code>.
            </p>
          )}

          {aviso && (
            <p
              role={aviso.tipo === 'error' ? 'alert' : 'status'}
              className={
                aviso.tipo === 'error'
                  ? 'mb-4 rounded-2xl border border-red-200 border-l-4 border-l-red-700 bg-red-50 px-4 py-3 text-sm text-red-800'
                  : 'mb-4 border border-stone-300 border-l-4 border-l-stone-900 bg-white px-4 py-3 text-sm text-stone-700'
              }
            >
              {aviso.mensaje}
            </p>
          )}

          {cargandoLista ? (
            <div
              role="status"
              className="flex items-center gap-3 border border-dashed border-stone-300 bg-white p-8 text-sm text-stone-600"
            >
              <span
                aria-hidden="true"
                className="size-4 animate-spin rounded-full border-2 border-stone-300 border-t-stone-900"
              />
              Cargando solicitudes…
            </div>
          ) : (
            <SolicitudTable
              solicitudes={visibles}
              filtrada={filtro !== 'todas'}
              onVerTodas={() => setFiltro('todas')}
              enAccion={enAccion}
              onCambio={aplicar}
            />
          )}
        </>
      )}
    </main>
  );
}

// Backend sin respuesta en producción: nunca datos de prueba. Aviso calmo
// mientras se reintenta solo; si se agota la espera, queda el botón.
function PanelConectando({
  agotado,
  cargando,
  onReintentar,
}: {
  agotado: boolean;
  cargando: boolean;
  onReintentar: () => void;
}) {
  return (
    <section
      role="status"
      aria-live="polite"
      className="mt-5 border border-stone-300 border-l-4 border-l-stone-900 bg-white p-6"
    >
      <h2 className="flex items-center gap-2 font-heading text-lg font-semibold text-stone-900">
        {agotado ? (
          <Unplug aria-hidden="true" className="size-4" />
        ) : (
          <span
            aria-hidden="true"
            className="size-4 animate-spin rounded-full border-2 border-stone-300 border-t-stone-900"
          />
        )}
        {agotado ? 'No fue posible conectar con el servidor' : 'Conectando con el servidor…'}
      </h2>
      <p className="mt-2 text-sm text-stone-600">
        {agotado
          ? 'El servidor no respondió en 90 segundos. Vuelve a intentarlo en unos momentos.'
          : 'Puede tardar hasta un minuto la primera vez. Reintentamos automáticamente.'}
      </p>
      <Button
        variant="outline"
        onClick={onReintentar}
        disabled={cargando}
        aria-busy={cargando}
        className="mt-4 border-stone-300 bg-white text-stone-900 hover:bg-stone-100"
      >
        Reintentar
      </Button>
    </section>
  );
}

// Bloqueo 503 (contrato §3): el backend no tiene ADMIN_TOKEN configurado.
// No es un problema del token del Oficial: se informa y se ofrece reintentar.
// Los mocks de demostración quedan bloqueados igual que en el 401.
function PanelServidorNoDisponible({
  mensaje,
  onReintentar,
}: {
  mensaje: string;
  onReintentar: () => void;
}) {
  return (
    <section
      role="alert"
      className="mt-5 border border-red-200 border-l-4 border-l-red-700 bg-red-50 p-6"
    >
      <h2 className="flex items-center gap-2 font-heading text-lg font-semibold text-red-900">
        <ServerCrash aria-hidden="true" className="size-4" />
        Servidor no disponible
      </h2>
      <p className="mt-2 text-sm text-red-800">{mensaje}</p>
      <p className="mt-1 font-mono text-[11px] text-red-700">
        La bandeja permanece bloqueada: no se cargan datos de demostración sin
        autorización del backend.
      </p>
      <Button
        variant="outline"
        onClick={onReintentar}
        className="mt-4 border-red-300 bg-white text-red-900 hover:bg-red-100"
      >
        Reintentar
      </Button>
    </section>
  );
}

// Chip de bandeja y filtro: monocromo (papel + tinta), sin competir con la
// urgencia. Activo = tinta invertida, como un sello.
function ChipResumen({
  valor,
  etiqueta,
  activo,
  onClick,
}: {
  valor: number;
  etiqueta: string;
  activo: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={activo}
      onClick={onClick}
      className="group flex min-h-9 items-baseline gap-2 rounded-2xl border border-stone-300 bg-white px-3 py-1.5 transition-colors hover:border-stone-900 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-stone-900/30 aria-pressed:border-stone-900 aria-pressed:bg-stone-900"
    >
      <span className="font-mono text-sm font-bold tabular-nums text-stone-900 group-aria-pressed:text-stone-50">
        {String(valor).padStart(2, '0')}
      </span>
      <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500 group-aria-pressed:text-stone-300">
        {etiqueta}
      </span>
    </button>
  );
}

// Tira de garantías: signifier visible de las defensas activas del sistema.
const GARANTIAS_SEGURIDAD = [
  'Escudo anti prompt-injection',
  'Minimización PII (Ley 21.719)',
  'Rate-limit API',
  'Trazabilidad human-in-the-loop',
] as const;

function SelloSeguridad() {
  return (
    <p
      aria-label="Garantías de seguridad activas"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 border border-stone-300 border-l-4 border-l-stone-900 bg-white px-4 py-2"
    >
      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-stone-900">
        <ShieldCheck aria-hidden="true" className="size-3.5" />
        Seguridad activa
      </span>
      <span aria-hidden="true" className="hidden text-stone-300 sm:inline">
        ·
      </span>
      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-stone-500">
        {GARANTIAS_SEGURIDAD.join(' · ')}
      </span>
    </p>
  );
}

// Métrica Norte del pitch, con etiquetas honestas: nadie ha usado el panel en
// trabajo real todavía. Los 20 min del triaje manual (lectura 3 + validación 5 +
// análisis legal 5 + redacción 7) son una ESTIMACIÓN, y por eso el ahorro también;
// validarlo es el objetivo del piloto (plan a 90 días). El tiempo de IA es una
// MEDICIÓN INTERNA: 3 llamadas reales el 21-10-2026, 3,4-3,7 s.
const MINUTOS_MANUALES_POR_CASO = 20;
const SEGUNDOS_IA_POR_CASO = '~4';

function formatearAhorro(minutos: number): string {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  if (horas === 0) return `${resto} min`;
  return `${horas} h ${String(resto).padStart(2, '0')} min`;
}

function ImpactoNegocio({ total }: { total: number }) {
  const minutosAhorrados = total * MINUTOS_MANUALES_POR_CASO;
  const horasHombre = (minutosAhorrados / 60).toLocaleString('es-CL', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  return (
    <section
      aria-label="Impacto de negocio (métrica norte)"
      className="mb-5 border border-stone-300 bg-white shadow-sm"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-200 px-4 py-2">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500">
          Impacto de negocio · métrica norte
        </h2>
        <p className="font-mono text-[11px] text-stone-500">
          {MINUTOS_MANUALES_POR_CASO} min manuales (estimado) → IA {SEGUNDOS_IA_POR_CASO} s (medición interna) + aprobación humana
        </p>
      </div>

      <dl className="grid gap-px bg-stone-200 sm:grid-cols-3">
        <Metrica
          etiqueta="Tiempo ahorrado (estimado)"
          valor={formatearAhorro(minutosAhorrados)}
          nota={`${total} caso(s) × ${MINUTOS_MANUALES_POR_CASO} min manuales estimados`}
        />
        <Metrica
          etiqueta="Horas-hombre legales (estimado)"
          valor={`${horasHombre} h`}
          nota="estimación por caso: lectura 3 + validación 5 + análisis 5 + redacción 7 min"
        />
        <Metrica
          etiqueta="Exposición a multas · art. 35"
          valor="Hasta 20.000 UTM"
          nota="leves 5.000 · graves 10.000 · gravísimas 20.000 UTM · vigente desde el 1-dic-2026"
        />
      </dl>
    </section>
  );
}

function Metrica({
  etiqueta,
  valor,
  nota,
}: {
  etiqueta: string;
  valor: string;
  nota: string;
}) {
  return (
    <div className="bg-white px-4 py-2.5">
      <dt className="font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500">
        {etiqueta}
      </dt>
      <dd className="mt-0.5 font-mono text-lg font-bold text-stone-900">{valor}</dd>
      <dd className="text-[11px] text-stone-500">{nota}</dd>
    </div>
  );
}
