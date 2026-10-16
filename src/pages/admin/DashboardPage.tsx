// Sala "panel administrativo": human-in-the-loop sobre las solicitudes IA.
// La lógica de datos no cambia; la lectura pasa a tabla de expedientes.

import { useCallback, useEffect, useState } from 'react';
import { cambiarEstado, listarSolicitudes } from '@/lib/api';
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
  const [cargandoLista, setCargandoLista] = useState(true);
  const [enAccion, setEnAccion] = useState<string | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);

  const recargar = useCallback(async () => {
    setCargandoLista(true);
    const { solicitudes: lista, fuente: origen } = await listarSolicitudes();
    setSolicitudes(lista);
    setFuente(origen);
    setCargandoLista(false);
  }, []);

  useEffect(() => {
    void recargar();
  }, [recargar]);

  async function aplicar(id: string, estado: Estado) {
    if (enAccion) return;
    setEnAccion(id);
    setAviso(null);
    try {
      const actualizada = await cambiarEstado(id, estado);
      setSolicitudes((previa) =>
        previa.map((s) => (s.id === id ? actualizada : s)),
      );
      setAviso({ tipo: 'ok', mensaje: `${id}: ${MENSAJE_OK[estado]}` });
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

      <section aria-label="Resumen de bandeja" className="mb-5 flex flex-wrap gap-2">
        <ChipResumen valor={pendientes} etiqueta="Pendientes" />
        <ChipResumen valor={altasPendientes} etiqueta="Alta urgencia" />
        <ChipResumen valor={aprobadas} etiqueta="Aprobadas" />
      </section>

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
        <SolicitudTable solicitudes={solicitudes} enAccion={enAccion} onCambio={aplicar} />
      )}
    </main>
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
