// Membrete: cabecera de "oficina administrativa" común a ambas salas.
// Tinta oscura (stone-900) con doble filete, como el encabezado de un documento
// oficial. El filete se tiñe con el cobre de marca (--cobre al 40 %,
// misma luminancia que stone-700) y la pestaña activa se subraya en arena
// (--cobre-luz, 8.1:1 sobre tinta oscura — WCAG AAA).

import { Link, useLocation } from 'react-router-dom';

const DESTINOS = [
  { ruta: '/', etiqueta: 'Solicitud ciudadana' },
  { ruta: '/admin', etiqueta: 'Panel del oficial' },
] as const;

// Foco visible sobre tinta oscura: arena, que es el único acento claro
// autorizado en el membrete.
const FOCO =
  'rounded-md outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobre-luz';

export default function Membrete() {
  const ubicacion = useLocation();

  return (
    <header className="border-b-4 border-double border-cobre/40 bg-papel text-tinta">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
        <Link to="/" className={`flex items-center gap-3 ${FOCO}`}>
          {/* Logo sin fondo: se funde directo con la tinta del membrete,
              sin el recuadro blanco que lo aislaba del resto de la barra.
              size-9 conserva la proporción que tenía con el marco anterior. */}
          <img
            src="/assets/logo.webp"
            alt=""
            aria-hidden="true"
            width={100}
            height={108}
            className="h-9 w-auto shrink-0 object-contain"
          />
          <span className="leading-tight">
            {/* Gótica de marca (UnifrakturMaguntia), coherente con la "L" del logo;
                solo para el nombre. "IA" va en la tipografía del sitio y en
                cobre-luz: en fraktur la I y la A se leen como "JU". */}
            <span className="block font-marca text-[1.35rem] leading-none tracking-wide text-tinta">
              LegalFactor
              <span className="ml-px font-sans text-[1.05rem] font-semibold tracking-normal text-cobre-luz">
                IA
              </span>
            </span>
            <span className="mt-1 block font-mono text-[10px] uppercase tracking-[0.2em] text-tenue">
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
                    ? 'text-stone-50 underline decoration-cobre-luz decoration-2 underline-offset-4'
                    : 'text-tenue hover:text-tinta'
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
