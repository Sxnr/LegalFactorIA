// Sala "formulario ciudadano": envía el reclamo al clasificador IA (Ley 21.719).

import { useState, type FormEvent } from 'react';
import { analizarSolicitud } from '../../lib/api';
import type { Solicitud } from '../../lib/types';

const MINIMO_CARACTERES = 10;

export default function SolicitudPage() {
  const [texto, setTexto] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<Solicitud | null>(null);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    const limpio = texto.trim();
    if (limpio.length < MINIMO_CARACTERES || cargando) return;
    setCargando(true);
    setError(null);
    setResultado(null);
    try {
      setResultado(await analizarSolicitud(limpio));
    } catch (exc) {
      setError(exc instanceof Error ? exc.message : 'Error inesperado.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="pagina">
      <h1 className="pagina__titulo">Solicitud ARCO+</h1>
      <p className="pagina__subtitulo">
        Ejerce tus derechos de Acceso, Rectificación, Cancelación, Oposición o
        Portabilidad bajo la Ley 21.719. Nuestra IA clasifica tu caso y un
        equipo humano revisa la respuesta.
      </p>

      <form className="tarjeta formulario" onSubmit={enviar}>
        <label htmlFor="reclamo">
          <strong>Cuéntanos qué necesitas</strong>
        </label>
        <textarea
          id="reclamo"
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
          placeholder="Ej: Quiero saber qué datos personales tiene de mí su banco y con quién los comparte."
          disabled={cargando}
          required
          minLength={MINIMO_CARACTERES}
        />
        <div className="formulario__pie">
          <button className="boton" type="submit" disabled={cargando}>
            {cargando ? 'Analizando…' : 'Analizar con IA'}
          </button>
          <span className="formulario__ayuda">
            {texto.trim().length} / {MINIMO_CARACTERES} caracteres mínimos ·
            datos de demostración
          </span>
        </div>
      </form>

      {cargando && (
        <div className="carga" role="status">
          <span className="spinner" aria-hidden="true" />
          Clasificando con IA bajo Ley 21.719…
        </div>
      )}

      {error && (
        <div className="aviso aviso--error" role="alert">
          No fue posible clasificar tu solicitud: {error}
        </div>
      )}

      {resultado && (
        <section className="tarjeta" aria-live="polite">
          <h2 style={{ marginTop: 0 }}>
            Solicitud registrada — {resultado.id}
          </h2>
          <div className="solicitud__cabecera">
            <span className={`badge badge--${resultado.tipoDerecho}`}>
              {resultado.tipoDerecho.toUpperCase()}
            </span>
            <span className={`badge badge--${resultado.urgencia}`}>
              urgencia {resultado.urgencia}
            </span>
            <span className={`badge badge--${resultado.estado}`}>
              {resultado.estado}
            </span>
          </div>
          <p style={{ marginBottom: '0.5rem' }}>{resultado.resumen}</p>
          <p className="aviso aviso--exito" style={{ marginBottom: 0 }}>
            Tu solicitud quedó en la cola del equipo jurídico. Recibirás
            respuesta tras su revisión humana.
          </p>
          {resultado.borradorResolucion && (
            <details className="borrador">
              <summary>Ver borrador de resolución propuesto por la IA</summary>
              <pre>{resultado.borradorResolucion}</pre>
            </details>
          )}
        </section>
      )}
    </main>
  );
}
