// Ventanilla pública: formulario de ingreso de solicitudes bajo la Ley 21.719.
// Un solo campo de texto (cero fricción) y un acuse de recibo sellado como
// feedback final. El borrador de la IA NO se muestra: la IA nunca le responde
// al ciudadano (human-in-the-loop, README §1).

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { LoaderCircle, Lock, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { AcuseRecibo } from '@/components/public/AcuseRecibo';
import { DerechoBadge } from '@/components/shared/DerechoBadge';
import {
  ErrorConexion,
  analizarSolicitud,
  despertarServidor,
  esperarServidor,
} from '@/lib/api';
import type { Solicitud, TipoDerecho } from '@/lib/types';

const MINIMO_CARACTERES = 10;
// La IA suele responder en pocos segundos (medición en docs/ARQUITECTURA.md); pasado este umbral se avisa que la
// espera puede llegar a ~25 s, el máximo antes de registrar sin triaje automático.
const AVISO_ESPERA_MS = 6000;

const DERECHOS: TipoDerecho[] = [
  'acceso',
  'rectificacion',
  'cancelacion',
  'oposicion',
  'portabilidad',
];

export default function SolicitudPage() {
  const [texto, setTexto] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<Solicitud | null>(null);
  const [demorado, setDemorado] = useState(false);
  // El servidor puede estar despertando (Render gratuito: hasta ~1 min).
  const [conectando, setConectando] = useState(false);
  const [sinConexion, setSinConexion] = useState(false);
  const cancelacion = useRef(new AbortController());
  const analizando = cargando && !conectando;

  useEffect(() => {
    despertarServidor(); // el ciudadano escribe mientras el backend arranca
    const controlador = cancelacion.current;
    return () => controlador.abort();
  }, []);

  useEffect(() => {
    if (!analizando) return;
    const temporizador = window.setTimeout(() => setDemorado(true), AVISO_ESPERA_MS);
    return () => {
      window.clearTimeout(temporizador);
      setDemorado(false);
    };
  }, [analizando]);

  async function presentar() {
    const limpio = texto.trim();
    if (limpio.length < MINIMO_CARACTERES || cargando) return;
    setCargando(true);
    setError(null);
    setSinConexion(false);
    setResultado(null);
    try {
      const espera = await esperarServidor(() => setConectando(true), cancelacion.current.signal);
      setConectando(false);
      if (espera === 'agotado') {
        setSinConexion(true);
        return;
      }
      // 'listo', o 'rechazado' (un bloqueador o la red cortó la comprobación
      // previa): se intenta el envío igual; si tampoco llega, se avisa abajo.
      setResultado(await analizarSolicitud(limpio));
    } catch (exc) {
      if (exc instanceof ErrorConexion) setSinConexion(true);
      else setError(exc instanceof Error ? exc.message : 'Error inesperado.');
    } finally {
      setConectando(false);
      setCargando(false);
    }
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    void presentar();
  }

  function reiniciar() {
    setResultado(null);
    setTexto('');
    setError(null);
  }

  const faltantes = Math.max(0, MINIMO_CARACTERES - texto.trim().length);

  return (
    // Marco oscuro (--papel #1c1917) con la hoja clara del formulario encima.
    // Las franjas ornamentales (diseño de Joaquín) cruzan todo el ancho de la
    // ventana, en el flujo normal y detrás del contenido (z-0): nunca fijas
    // sobre el formulario. La imagen va centrada a su proporción real (el reloj
    // se ve completo) y sus dos líneas se prolongan con CSS hasta los bordes. En móvil la superior se oculta para que el formulario quede arriba.
    <div className="flex min-h-[calc(100vh-4rem)] w-full flex-col bg-papel">
      <FranjaOrnamental
        src="/assets/franja-superior.webp"
        ancho={1344}
        alto={123}
        lineas={[21, 101]}
        altoMin={90}
        altoMax={130}
        className="franja-compacta hidden sm:block"
      />

      {/* La tarjeta se monta levemente sobre el borde inferior de la franja. */}
      <div className="relative z-10 sm:-mt-5 sm:px-4 sm:[@media(max-height:820px)]:-mt-7">
        <main className="mx-auto max-w-2xl bg-stone-50 px-4 py-5 shadow-xl ring-1 ring-stone-900/10 sm:rounded-3xl sm:px-8 sm:py-4">
        <header className="mb-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-stone-500">
            Formulario de ingreso
          </p>
          <h1 className="font-heading text-2xl font-semibold text-stone-900">
            Solicitud ARCO+
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-stone-600">
            Ejerce tus derechos de Acceso, Rectificación, Cancelación, Oposición o
            Portabilidad (arts. 5 a 9 de la Ley 19.628, modificada por la Ley 21.719,
            vigente desde el 1 de diciembre de 2026). Describe tu caso con tus
            palabras: el equipo jurídico revisa cada solicitud y responde dentro de
            30 días corridos desde su ingreso (art. 11).
          </p>
        </header>

        <ul
          aria-label="Derechos ARCO+ disponibles"
          className="mb-4 flex flex-wrap gap-1.5"
        >
          {DERECHOS.map((derecho) => (
            <li key={derecho}>
              <DerechoBadge tipo={derecho} />
            </li>
          ))}
        </ul>

        {resultado ? (
          <section className="space-y-4">
            <AcuseRecibo solicitud={resultado} />
            <Button
              type="button"
              variant="outline"
              onClick={reiniciar}
              className="border-stone-300 bg-white text-stone-700 hover:bg-stone-100 hover:text-stone-900"
            >
              Registrar otra solicitud
            </Button>
          </section>
        ) : (
          <Card size="sm" className="rounded-2xl border border-stone-200/90 bg-white shadow-sm">
            <CardHeader className="border-b border-stone-300">
              <CardTitle className="text-base text-stone-900">
                Describa su solicitud
              </CardTitle>
              <CardDescription className="text-stone-500">
                Rellene a continuación su solicitud e inquietudes.<br />Todo lo demás lo resuelve el equipo jurídico.
              </CardDescription>
              {/* Meta del formulario: en pantallas estrechas cede el sitio al
                  título (CardHeader usa grid 1fr/auto cuando hay acción). */}
              <CardAction>
                <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500 max-sm:hidden">
                  Form. ARCO+ / N.° al registrar
                </span>
              </CardAction>
            </CardHeader>

            <CardContent>
              <form onSubmit={enviar} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="reclamo" className="text-stone-800">
                    ¿Qué necesita?{' '}
                    <span aria-hidden="true" className="text-stone-400">
                      *
                    </span>
                  </Label>
                  <Textarea
                    id="reclamo"
                    value={texto}
                    onChange={(evento) => setTexto(evento.target.value)}
                    placeholder="Ej: Quiero saber qué datos personales tiene de mí mi banco y con quién los comparte."
                    disabled={cargando}
                    required
                    minLength={MINIMO_CARACTERES}
                    maxLength={4000}
                    aria-describedby="reclamo-ayuda"
                    className="min-h-24 rounded-xl border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus-visible:border-ring focus-visible:ring-ring/40"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div id="reclamo-ayuda" className="max-w-sm space-y-1 text-xs text-stone-500">
                      <p>
                        Descríbalo con sus palabras. No necesita adjuntar documentos
                        en este paso.
                      </p>
                      <p className="flex items-start gap-1.5 text-stone-400">
                        <Lock aria-hidden="true" className="mt-0.5 size-3 shrink-0" />
                        <span>
                          Sus RUT, correos y teléfonos se minimizan automáticamente
                          antes del análisis IA. Demo con datos 100 % sintéticos.
                        </span>
                      </p>
                    </div>
                    <p
                      aria-live="polite"
                      className="font-mono text-[11px] text-stone-500"
                    >
                      {faltantes > 0
                        ? `+${faltantes} caracteres para el mínimo`
                        : `${texto.trim().length} caracteres`}
                    </p>
                  </div>
                </div>

                <Separator className="bg-stone-200" />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="max-w-xs text-xs text-stone-500">
                    Un Oficial de Cumplimiento revisa cada caso. La IA no responde
                    por la empresa.
                  </p>
                  <Button
                    type="submit"
                    disabled={cargando || faltantes > 0}
                    aria-busy={cargando}
                    className="h-auto min-h-11 rounded-full bg-stone-900 px-5 py-2.5 text-stone-50 hover:bg-stone-800 max-sm:w-full"
                  >
                    {cargando ? (
                      <>
                        <LoaderCircle aria-hidden="true" className="animate-spin" />
                        Registrando…
                      </>
                    ) : (
                      <>
                        Presentar solicitud
                        <Send aria-hidden="true" />
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {cargando && !resultado && (
          <p
            role="status"
            className="mt-4 flex items-center gap-2 text-sm text-stone-600"
          >
            <span
              aria-hidden="true"
              className="size-4 animate-spin rounded-full border-2 border-stone-300 border-t-stone-900"
            />
            {conectando
              ? 'Conectando con el servidor… (puede tardar hasta un minuto la primera vez)'
              : demorado
              ? 'Está tardando más de lo habitual. Puede demorar hasta 25 segundos; tu solicitud no se pierde, no cierres esta página.'
              : 'Registrando y clasificando tu solicitud…'}
          </p>
        )}

        {sinConexion && !cargando && (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-stone-300 border-l-4 border-l-stone-900 bg-white px-4 py-3 text-sm text-stone-700"
          >
            <p>
              <span className="font-semibold text-stone-900">
                No pudimos conectar con el servidor.
              </span>{' '}
              Tu texto sigue aquí; vuelve a intentarlo en unos momentos.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void presentar()}
              className="border-stone-300 bg-white text-stone-900 hover:bg-stone-100"
            >
              Reintentar
            </Button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-red-200 border-l-4 border-l-red-700 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <span className="font-semibold">
              No fue posible registrar la solicitud.
            </span>{' '}
            {error}
          </div>
        )}
      </main>
      </div>

      {/* Franja ornamental inferior: a todo el ancho, justo después de la
          tarjeta (no al fondo de la página) y detrás del contenido. */}
      <FranjaOrnamental
        src="/assets/franja-inferior.webp"
        ancho={1344}
        alto={86}
        lineas={[2, 82]}
        altoMin={40}
        altoMax={96}
        className="mt-8 opacity-90 sm:mt-10"
      />
    </div>
  );
}

// Franja ornamental a todo el ancho sin deformar la imagen. La imagen escala con
// el ancho de la ventana (alto = 100vw × proporción, acotado entre altoMin y
// altoMax: el reloj siempre completo) y sus extremos se desvanecen con
// mask-image (12 % por lado). Sus dos líneas horizontales (filas `lineas` de la
// imagen, 3 px de grosor) se prolongan con CSS hasta los bordes y, dentro de la
// zona de fundido, se desvanecen al revés, para que el trazo no se corte ni se
// duplique. Decorativa (aria-hidden).
const FUNDIDO = 0.12;

function FranjaOrnamental({
  src,
  ancho,
  alto,
  lineas,
  altoMin,
  altoMax,
  className = '',
}: {
  src: string;
  ancho: number;
  alto: number;
  lineas: [number, number];
  altoMin: number;
  altoMax: number;
  className?: string;
}) {
  const anchoImagen = `calc(var(--franja-h) * ${ancho} / ${alto})`;
  const fundido = `calc(${anchoImagen} * ${FUNDIDO})`;
  // Cada línea lateral llega hasta el borde de la imagen más la zona de fundido.
  const largoLinea = `max(0px, calc(50% - ${anchoImagen} / 2 + ${fundido}))`;
  const variables = {
    '--franja-min': `${altoMin}px`,
    '--franja-max': `${altoMax}px`,
    '--franja-proporcion': `${alto / ancho}`,
  } as CSSProperties;
  return (
    <div
      aria-hidden="true"
      style={variables}
      className={`franja pointer-events-none relative z-0 h-(--franja-h) w-full overflow-hidden ${className}`}
    >
      {lineas.map((fila) =>
        (['izquierda', 'derecha'] as const).map((lado) => (
          <span
            key={`${fila}-${lado}`}
            className={`absolute ${lado === 'izquierda' ? 'left-0' : 'right-0'}`}
            style={{
              top: `${(fila / alto) * 100}%`,
              height: `${(3 / alto) * 100}%`,
              width: largoLinea,
              background: `linear-gradient(to ${lado === 'izquierda' ? 'right' : 'left'}, rgb(200 172 149 / 0.5) calc(100% - ${fundido}), transparent 100%)`,
            }}
          />
        )),
      )}
      <img
        src={src}
        alt=""
        width={ancho}
        height={alto}
        className="absolute top-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2 [mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)] [-webkit-mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)]"
      />
    </div>
  );
}
