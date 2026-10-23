// Fila de expediente: jerarquía de lectura de un vistazo (README §4).
// Protagonistas: folio con su plazo, clasificación, urgencia y resumen IA. La
// identidad del titular no ocupa columna: la PII viaja enmascarada a la IA y en
// la bandeja solo se indica qué tipos se protegieron. El reclamo original, el borrador editable y la bitácora viven
// colapsados en el detalle, en segundo plano.

import { useRef, useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { DerechoBadge } from '@/components/shared/DerechoBadge';
import { UrgencyBadge } from '@/components/shared/UrgencyBadge';
import { ActaAcciones } from './ActaAcciones';
import { Bitacora } from './Bitacora';
import { PlazoBadge } from './PlazoBadge';
import { SolicitudActions } from './SolicitudActions';
import { formatearFecha, formatearHora } from '@/lib/formato';
import type { Estado, Solicitud } from '@/lib/types';

// Límites del contrato §2 para `borrador_resolucion`.
const MINIMO_BORRADOR = 50;
const MAXIMO_BORRADOR = 4000;

interface Props {
  solicitud: Solicitud;
  enCurso: boolean;
  bloqueado: boolean;
  onCambio: (id: string, estado: Estado, borrador?: string) => void;
}

/**
 * Texto con que arranca el editor. En triaje manual sin resolución previa del
 * Oficial, el borrador vigente es un aviso fijo del backend: el editor parte vacío.
 */
function borradorInicial(solicitud: Solicitud): string {
  const yaRedactado = solicitud.bitacora?.some((e) => e.evento === 'aprobada') ?? false;
  if (solicitud.triajeManual && !yaRedactado) return '';
  return solicitud.borradorResolucion ?? '';
}

export function SolicitudRow({ solicitud, enCurso, bloqueado, onCambio }: Props) {
  const [abierto, setAbierto] = useState(false);
  const [borrador, setBorrador] = useState(() => borradorInicial(solicitud));
  // Si el backend devuelve otro borrador u otro estado, el editor se resincroniza.
  const clave = `${solicitud.estado}|${solicitud.borradorResolucion ?? ''}`;
  const [clavePrevia, setClavePrevia] = useState(clave);
  if (clave !== clavePrevia) {
    setClavePrevia(clave);
    setBorrador(borradorInicial(solicitud));
  }
  const editor = useRef<HTMLTextAreaElement>(null);
  const idDetalle = `detalle-${solicitud.id}`;
  const idAyuda = `ayuda-borrador-${solicitud.id}`;

  const pendiente = solicitud.estado === 'pendiente';
  const manual = solicitud.triajeManual === true;
  const original = solicitud.borradorOriginalIA ?? (manual ? null : solicitud.borradorResolucion ?? null);
  const limpio = borrador.trim();
  const modificado = original !== null ? limpio !== original.trim() : limpio !== '';
  const cambiado = limpio !== (solicitud.borradorResolucion ?? '').trim();
  // Solo viaja si el Oficial lo cambió; en triaje manual siempre (es su redacción).
  const aEnviar = manual || cambiado ? limpio : undefined;
  const largoInvalido =
    aEnviar !== undefined && (limpio.length < MINIMO_BORRADOR || limpio.length > MAXIMO_BORRADOR);
  // El aviso en rojo espera a que haya texto: un editor vacío no es un error todavía.
  const marcarInvalido = largoInvalido && limpio.length > 0;
  const motivoBloqueo = largoInvalido
    ? manual && limpio.length === 0
      ? 'Redacta la resolución para poder aprobar.'
      : `La resolución debe tener entre ${MINIMO_BORRADOR} y ${MAXIMO_BORRADOR.toLocaleString('es-CL')} caracteres.`
    : null;

  function abrirEditor() {
    setAbierto(true);
    requestAnimationFrame(() => editor.current?.focus());
  }

  return (
    <>
      <TableRow
        data-estado={solicitud.estado}
        className="border-stone-200 transition-colors max-md:grid max-md:grid-cols-[1fr_auto] max-md:gap-x-3 max-md:gap-y-2 max-md:px-3 max-md:py-3 hover:bg-stone-100/60 data-[estado=aprobada]:bg-stone-50/80 data-[estado=rechazada]:bg-stone-50/40 data-[estado=rechazada]:opacity-80"
      >
        <TableCell className="align-top whitespace-nowrap font-mono max-md:block max-md:whitespace-normal max-md:px-1">
          <span className="block text-xs font-bold text-stone-900">{solicitud.id}</span>
          <span className="block text-[11px] font-normal text-stone-500">
            {formatearFecha(solicitud.createdAt)} · {formatearHora(solicitud.createdAt)}
          </span>
          {solicitud.plazo && (
            <PlazoBadge
              plazo={solicitud.plazo}
              estado={solicitud.estado}
              resueltoEn={solicitud.resueltoEn}
            />
          )}
        </TableCell>

        <TableCell className="align-top max-md:block max-md:justify-self-end max-md:px-1">
          <DerechoBadge tipo={solicitud.tipoDerecho} />
        </TableCell>

        <TableCell className="align-top max-md:block max-md:whitespace-normal max-md:px-1 max-md:col-span-2">
          <UrgencyBadge urgencia={solicitud.urgencia} />
          {manual && (
            <span
              title={solicitud.motivoTriajeManual ?? undefined}
              className="mt-1.5 block font-mono text-[10px] uppercase tracking-wide text-stone-700"
            >
              Triaje manual · IA no disponible
            </span>
          )}
          {solicitud.justificacionUrgencia && (
            <p className="mt-1.5 max-w-[230px] whitespace-normal break-words text-[11px] leading-snug text-stone-500 max-md:max-w-none">
              {solicitud.justificacionUrgencia}
            </p>
          )}
        </TableCell>

        <TableCell className="max-w-[340px] align-top whitespace-normal max-md:block max-md:whitespace-normal max-md:px-1 max-md:col-span-2 max-md:max-w-none">
          <p className="line-clamp-2 text-sm font-medium text-stone-800">
            {solicitud.resumen}
          </p>
          {solicitud.piiProtegida && solicitud.piiProtegida.length > 0 && (
            <span
              title="Tipos de dato personal enmascarados antes de enviar el texto a la IA (minimización, Ley 21.719)"
              className="mt-1 block font-mono text-[10px] uppercase tracking-wide text-stone-500"
            >
              PII enmascarada: {solicitud.piiProtegida.join(' · ')}
            </span>
          )}
          <button
            type="button"
            aria-expanded={abierto}
            aria-controls={idDetalle}
            onClick={() => setAbierto((valor) => !valor)}
            className="foco-marca mt-1.5 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wide text-stone-500 underline-offset-2 transition-colors hover:text-stone-900 hover:underline"
          >
            <ChevronDown
              aria-hidden="true"
              className={`size-3 transition-transform ${abierto ? 'rotate-180' : ''}`}
            />
            {abierto ? 'Ocultar expediente' : 'Ver expediente'}
          </button>
        </TableCell>

        <TableCell className="align-top max-md:block max-md:whitespace-normal max-md:px-1 max-md:col-span-2">
          <SolicitudActions
            solicitud={solicitud}
            enCurso={enCurso}
            bloqueado={bloqueado}
            motivoBloqueo={pendiente ? motivoBloqueo : null}
            onRedactar={abrirEditor}
            onCambio={(id, estado) =>
              onCambio(id, estado, estado === 'aprobada' ? aEnviar : undefined)
            }
          />
        </TableCell>
      </TableRow>

      {abierto && (
        <TableRow
          id={idDetalle}
          className="border-stone-200 bg-stone-50/60 hover:bg-stone-50/60 max-md:block"
        >
          <TableCell colSpan={5} className="whitespace-normal p-0 max-md:block">
            <div className="grid gap-6 border-l-4 border-stone-900 px-4 py-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <div className="space-y-5">
                {solicitud.solicitante && (
                  <p className="font-mono text-[11px] text-stone-500">
                    Titular: {solicitud.solicitante.nombre} · {solicitud.solicitante.rut}
                  </p>
                )}
                <section aria-label="Reclamo original del ciudadano">
                  <h4 className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500">
                    Reclamo original
                  </h4>
                  <p className="border-l-2 border-stone-300 pl-3 text-sm italic text-stone-500">
                    «{solicitud.textoLibre}»
                  </p>
                </section>
                {solicitud.bitacora && solicitud.bitacora.length > 0 && (
                  <Bitacora eventos={solicitud.bitacora} />
                )}
              </div>

              <section aria-label="Resolución del expediente">
                <div className="mb-1.5 flex flex-wrap items-center gap-2">
                  <h4 className="font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500">
                    {pendiente
                      ? manual
                        ? 'Resolución — redacción del Oficial'
                        : 'Borrador de resolución — propuesta IA'
                      : solicitud.estado === 'aprobada'
                        ? 'Resolución aprobada'
                        : 'Borrador no aprobado'}
                  </h4>
                  {pendiente && !manual && modificado && (
                    <span className="border border-stone-900 px-1.5 font-mono text-[10px] uppercase tracking-[0.15em] text-stone-900">
                      Modificado
                    </span>
                  )}
                  {solicitud.estado === 'aprobada' && typeof solicitud.editadoPorOficial === 'boolean' && (
                    <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500">
                      · {solicitud.editadoPorOficial ? 'editada por el Oficial' : 'sin edición'}
                    </span>
                  )}
                </div>

                {pendiente ? (
                  <>
                    {manual && (
                      <p className="mb-2 text-xs text-stone-600">
                        La IA no clasificó este caso
                        {solicitud.motivoTriajeManual ? ` (${solicitud.motivoTriajeManual})` : ''}.
                        Lee el reclamo, identifica el derecho y redacta la resolución.
                      </p>
                    )}
                    <Textarea
                      ref={editor}
                      value={borrador}
                      onChange={(evento) => setBorrador(evento.target.value)}
                      maxLength={MAXIMO_BORRADOR}
                      aria-label={`Resolución de ${solicitud.id}`}
                      aria-describedby={idAyuda}
                      aria-invalid={marcarInvalido || undefined}
                      placeholder="Redacta la resolución: derecho ejercido, artículo, plazo de 30 días corridos (art. 11)…"
                      className="min-h-40 rounded-2xl border-stone-300 bg-white font-mono text-xs leading-relaxed text-stone-800 md:text-xs"
                    />
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                      <p
                        id={idAyuda}
                        className={`font-mono text-[11px] tabular-nums ${marcarInvalido ? 'text-red-800' : 'text-stone-500'}`}
                      >
                        {limpio.length.toLocaleString('es-CL')} / {MAXIMO_BORRADOR.toLocaleString('es-CL')}
                        {motivoBloqueo ? ` · ${motivoBloqueo}` : ''}
                      </p>
                      {original !== null && modificado && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setBorrador(original)}
                          className="h-7 text-stone-600 hover:text-stone-900"
                        >
                          <RotateCcw aria-hidden="true" />
                          Restaurar borrador IA
                        </Button>
                      )}
                    </div>
                  </>
                ) : solicitud.borradorResolucion ? (
                  <>
                    <p className="rounded-2xl border border-stone-200 bg-white p-3 font-mono text-xs leading-relaxed text-stone-700">
                      {solicitud.borradorResolucion}
                    </p>
                    {solicitud.estado === 'aprobada' && <ActaAcciones solicitud={solicitud} />}
                  </>
                ) : (
                  <p className="text-sm text-stone-500">Sin texto de resolución.</p>
                )}
              </section>
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
  );
}
