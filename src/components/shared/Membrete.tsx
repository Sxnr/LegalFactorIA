// Membrete: cabecera de "oficina administrativa" común a ambas salas.
// Tinta oscura (stone-900) con doble filete, como el encabezado de un documento
// oficial. El filete se tiñe con el cobre de marca (--brand-copper al 40 %,
// misma luminancia que stone-700) y la pestaña activa se subraya en arena
// (--brand-sand, 8.1:1 sobre tinta oscura — WCAG AAA).

import { Link, useLocation } from 'react-router-dom';

const DESTINOS = [
  { ruta: '/', etiqueta: 'Solicitud ciudadana' },
  { ruta: '/admin', etiqueta: 'Panel del oficial' },
] as const;

// Foco visible sobre tinta oscura: arena, que es el único acento claro
// autorizado en el membrete.
const FOCO =
  'rounded-md outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-sand';

export default function Membrete() {
  const ubicacion = useLocation();

  return (
    <header className="border-b-4 border-double border-brand-copper/40 bg-stone-900 text-stone-100">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
        <Link to="/" className={`flex items-center gap-3 ${FOCO}`}>
          {/* Logo sin fondo: se funde directo con la tinta del membrete,
              sin el recuadro blanco que lo aislaba del resto de la barra.
              size-9 conserva la proporción que tenía con el marco anterior. */}
          <img
            src="/assets/logo.png"
            alt=""
            aria-hidden="true"
            width={421}
            height={449}
            className="size-9 shrink-0 object-contain"
          />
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
                className={`rounded-sm px-0.5 font-mono text-[11px] uppercase tracking-[0.15em] transition-colors ${FOCO} ${
                  activo
                    ? 'text-stone-50 underline decoration-brand-sand decoration-2 underline-offset-4'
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
