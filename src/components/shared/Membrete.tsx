// Membrete: cabecera de "oficina administrativa" común a ambas salas.
// Tinta oscura (stone-900) con doble filete, como el encabezado de un documento oficial.

import { Link, useLocation } from 'react-router-dom';

const DESTINOS = [
  { ruta: '/', etiqueta: 'Solicitud ciudadana' },
  { ruta: '/admin', etiqueta: 'Panel del oficial' },
] as const;

export default function Membrete() {
  const ubicacion = useLocation();

  return (
    <header className="border-b-4 border-double border-stone-700 bg-stone-900 text-stone-100">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid size-9 place-items-center rounded-lg border border-stone-600 bg-stone-800 font-mono text-xs font-bold"
          >
            LF
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold tracking-wide">
              LegalFactorIA
            </span>
            <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-stone-400">
              Gestión de solicitudes ARCO+
            </span>
          </span>
        </Link>

        <nav aria-label="Vistas del sistema" className="flex items-center gap-4">
          {DESTINOS.map((destino) => {
            const activo = ubicacion.pathname === destino.ruta;
            return (
              <Link
                key={destino.ruta}
                to={destino.ruta}
                aria-current={activo ? 'page' : undefined}
                className={`font-mono text-[11px] uppercase tracking-[0.15em] transition-colors ${
                  activo
                    ? 'text-stone-50 underline decoration-stone-500 underline-offset-4'
                    : 'text-stone-400 hover:text-stone-100'
                }`}
              >
                {destino.etiqueta}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
