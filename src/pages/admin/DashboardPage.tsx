// Sala "panel administrativo": human-in-the-loop sobre las solicitudes IA.

import { useCallback, useEffect, useState } from 'react';
import { cambiarEstado, listarSolicitudes } from '../../lib/api';
import type { Estado, Solicitud } from '../../lib/types';

const ETIQUETA_ESTADO: Record<Estado, string> = {
  pendiente: 'Pendiente',
  aprobada: 'Aprobada',
  rechazada: 'Rechazada',
};

export default function DashboardPage() {
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
  const [fuente, setFuente] = useState<'api' | 'mock' | null>(null);
  const [cargandoLista, setCargandoLista] = useState(true);
  const [enAccion, setEnAccion] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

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
      setAviso(`${id} ${ETIQUETA_ESTADO[estado].toLowerCase()} correctamente.`);
    } catch (exc) {
      const mensaje = exc instanceof Error ? exc.message : 'Error inesperado.';
      setAviso(`No se pudo actualizar ${id}: ${mensaje}`);
      // Re sincroniza con el backend si la actualización local no ocurrió.
      void recargar();
    } finally {
      setEnAccion(null);
    }
  }

  return (
    <main className="pagina">
      <h1 className="pagina__titulo">Panel de aprobación</h1>
      <p className="pagina__subtitulo">
        Human-in-the-loop: la IA propone, una persona decide. Toda resolución
        requiere aprobación explícita.
      </p>

      {fuente === 'mock' && (
        <div className="aviso aviso--info" role="status">
          Backend no disponible — mostrando datos de demostración. Arranca la
          API con <code>uvicorn main:app</code> desde <code>backend/</code>.
        </div>
      )}

      {aviso && (
        <div className="aviso aviso--info" role="status">
          {aviso}
        </div>
      )}

      {cargandoLista ? (
        <div className="carga" role="status">
          <span className="spinner" aria-hidden="true" />
          Cargando solicitudes…
        </div>
      ) : (
        solicitudes.map((solicitud) => (
          <article className="tarjeta" key={solicitud.id}>
            <header className="solicitud__cabecera">
              <span className="solicitud__id">{solicitud.id}</span>
              <span className={`badge badge--${solicitud.tipoDerecho}`}>
                {solicitud.tipoDerecho.toUpperCase()}
              </span>
              <span className={`badge badge--${solicitud.urgencia}`}>
                urgencia {solicitud.urgencia}
              </span>
              <span className={`badge badge--${solicitud.estado}`}>
                {ETIQUETA_ESTADO[solicitud.estado]}
              </span>
              <time className="solicitud__fecha" dateTime={solicitud.createdAt}>
                {solicitud.createdAt}
              </time>
            </header>

            <p className="solicitud__texto">«{solicitud.textoLibre}»</p>
            <p style={{ margin: '0.25rem 0 0' }}>{solicitud.resumen}</p>

            {solicitud.borradorResolucion && (
              <details className="borrador">
                <summary>Ver borrador de resolución (propuesta IA)</summary>
                <pre>{solicitud.borradorResolucion}</pre>
              </details>
            )}

            <footer className="solicitud__acciones">
              <button
                className="boton boton--exito"
                disabled={solicitud.estado === 'aprobada' || enAccion !== null}
                onClick={() => void aplicar(solicitud.id, 'aprobada')}
              >
                {enAccion === solicitud.id ? 'Guardando…' : 'Aprobar'}
              </button>
              <button
                className="boton boton--error"
                disabled={solicitud.estado === 'rechazada' || enAccion !== null}
                onClick={() => void aplicar(solicitud.id, 'rechazada')}
              >
                Rechazar
              </button>
              <button
                className="boton boton--fantasma"
                disabled={solicitud.estado === 'pendiente' || enAccion !== null}
                onClick={() => void aplicar(solicitud.id, 'pendiente')}
              >
                Volver a pendiente
              </button>
            </footer>
          </article>
        ))
      )}

      {!cargandoLista && solicitudes.length === 0 && (
        <p className="aviso aviso--info">
          No hay solicitudes todavía. Crea una desde el formulario ciudadano.
        </p>
      )}
    </main>
  );
}
