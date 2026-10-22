// Sala "panel administrativo": human-in-the-loop sobre las solicitudes IA.
// La lógica de datos no cambia; la lectura pasa a tabla de expedientes.

import { useCallback, useEffect, useState } from 'react';
import { ServerCrash, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cambiarEstado, listarSolicitudes, type ErrorBloqueo } from '@/lib/api';
import { PantallaAcceso } from '@/components/admin/PantallaAcceso';
import { SolicitudTable } from '@/components/admin/SolicitudTable';
import type { Estado, Solicitud } from '@/lib/types';

type Aviso = { tipo: 'ok' | 'error'; mensaje: string };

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

  const recargar = useCallback(async () => {
    setCargandoLista(true);
    const {
      solicitudes: lista,
      fuente: origen,
      error,
    } = await listarSolicitudes();
    setSolicitudes(error ? [] : lista);
    setFuente(origen);
    setBloqueo(error);
    setCargandoLista(false);
  }, []);

  useEffect(() => {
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

  const pendientes = solicitudes.filter((s) => s.estado === 'pendiente').length;
  const altasPendientes = solicitudes.filter(
    (s) => s.estado === 'pendiente' && s.urgencia === 'alta',
  ).length;
  const aprobadas = solicitudes.filter((s) => s.estado === 'aprobada').length;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-5">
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
      </header>

      <SelloSeguridad />

      {bloqueo ? (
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
            aria-label="Resumen de bandeja"
            className="mt-5 mb-5 flex flex-wrap gap-2"
          >
            <ChipResumen valor={pendientes} etiqueta="Pendientes" />
            <ChipResumen valor={altasPendientes} etiqueta="Alta urgencia" />
            <ChipResumen valor={aprobadas} etiqueta="Aprobadas" />
          </section>

          <ImpactoNegocio total={solicitudes.length} />

          {fuente === 'mock' && (
            <p
              role="status"
              className="mb-4 border border-stone-300 border-l-4 border-l-stone-900 bg-white px-4 py-3 text-sm text-stone-700"
            >
              Backend no disponible — mostrando datos de demostración. Arranca la API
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
              solicitudes={solicitudes}
              enAccion={enAccion}
              onCambio={aplicar}
            />
          )}
        </>
      )}
    </main>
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

// Chip de bandeja: monocromo (papel + tinta), sin competir con la urgencia.
function ChipResumen({ valor, etiqueta }: { valor: number; etiqueta: string }) {
  return (
    <div className="flex items-baseline gap-2 rounded-2xl border border-stone-300 bg-white px-3 py-1.5">
      <span className="font-mono text-sm font-bold text-stone-900">
        {String(valor).padStart(2, '0')}
      </span>
      <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500">
        {etiqueta}
      </span>
    </div>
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

// Métrica Norte del pitch: impacto de negocio calculado en vivo de la bandeja.
// Triaje manual (20 min: lectura 3 + validación 5 + análisis legal 5 + redacción 7)
// → triaje IA más la aprobación de una persona (human-in-the-loop). El tiempo de
// IA es la mediana medida el 21-10-2026: 8 llamadas reales, rango 1,7–2,6 s.
const MINUTOS_MANUALES_POR_CASO = 20;
const SEGUNDOS_IA_POR_CASO = '2,3';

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
          triaje manual {MINUTOS_MANUALES_POR_CASO} min → IA {SEGUNDOS_IA_POR_CASO} s (mediana medida) + aprobación humana
        </p>
      </div>

      <dl className="grid gap-px bg-stone-200 sm:grid-cols-3">
        <Metrica
          etiqueta="Tiempo ahorrado en la bandeja"
          valor={formatearAhorro(minutosAhorrados)}
          nota={`${total} caso(s) × ${MINUTOS_MANUALES_POR_CASO} min manuales`}
        />
        <Metrica
          etiqueta="Ahorro en horas-hombre legales"
          valor={`${horasHombre} h`}
          nota="lectura 3 + validación 5 + análisis 5 + redacción 7 min"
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
