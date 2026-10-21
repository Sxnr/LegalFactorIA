// Fila de expediente: jerarquía de lectura de un vistazo (README §4).
// Protagonistas: folio, solicitante, clasificación, urgencia y resumen IA.
// El reclamo original (caótico) y el borrador viven colapsados, en segundo plano.

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { TableCell, TableRow } from '@/components/ui/table';
import { DerechoBadge } from '@/components/shared/DerechoBadge';
import { UrgencyBadge } from '@/components/shared/UrgencyBadge';
import { SolicitudActions } from './SolicitudActions';
import { formatearFecha, formatearHora } from '@/lib/formato';
import type { Estado, Solicitud } from '@/lib/types';

interface Props {
  solicitud: Solicitud;
  enCurso: boolean;
  bloqueado: boolean;
  onCambio: (id: string, estado: Estado) => void;
}

export function SolicitudRow({ solicitud, enCurso, bloqueado, onCambio }: Props) {
  const [abierto, setAbierto] = useState(false);
  const idDetalle = `detalle-${solicitud.id}`;

  return (
    <>
      <TableRow
        data-estado={solicitud.estado}
        className="border-stone-200 transition-colors hover:bg-stone-100/60 data-[estado=aprobada]:bg-stone-50/80 data-[estado=rechazada]:bg-stone-50/40 data-[estado=rechazada]:opacity-80"
      >
        <TableCell className="align-top whitespace-nowrap font-mono">
          <span className="block text-xs font-bold text-stone-900">{solicitud.id}</span>
          <span className="block text-[11px] font-normal text-stone-500">
            {formatearFecha(solicitud.createdAt)} · {formatearHora(solicitud.createdAt)}
          </span>
        </TableCell>

        <TableCell className="hidden align-top lg:table-cell">
          {solicitud.solicitante ? (
            <>
              <span className="block text-sm font-medium text-stone-900">
                {solicitud.solicitante.nombre}
              </span>
              <span className="block font-mono text-[11px] font-normal text-stone-500">
                {solicitud.solicitante.rut}
              </span>
            </>
          ) : (
            <span className="text-xs text-stone-400">Sin identificar</span>
          )}
          {solicitud.piiProtegida && solicitud.piiProtegida.length > 0 && (
            <span
              title="Tipos de PII enmascarados antes de enviar el texto al LLM (minimización, Ley 21.719)"
              className="mt-1 block font-mono text-[10px] uppercase tracking-wide text-stone-400"
            >
              PII protegida: {solicitud.piiProtegida.join(' · ')}
            </span>
          )}
        </TableCell>

        <TableCell className="align-top">
          <DerechoBadge tipo={solicitud.tipoDerecho} />
        </TableCell>

        <TableCell className="align-top">
          <UrgencyBadge urgencia={solicitud.urgencia} />
          {solicitud.justificacionUrgencia && (
            <p className="mt-1.5 max-w-[210px] whitespace-normal break-words text-[11px] leading-snug text-stone-500">
              {solicitud.justificacionUrgencia}
            </p>
          )}
        </TableCell>

        <TableCell className="max-w-[340px] align-top whitespace-normal">
          <p className="line-clamp-2 text-sm font-medium text-stone-800">
            {solicitud.resumen}
          </p>
          <button
            type="button"
            aria-expanded={abierto}
            aria-controls={idDetalle}
            onClick={() => setAbierto((valor) => !valor)}
            className="mt-1.5 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wide text-stone-500 underline-offset-2 transition-colors hover:text-stone-900 hover:underline"
          >
            <ChevronDown
              aria-hidden="true"
              className={`size-3 transition-transform ${abierto ? 'rotate-180' : ''}`}
            />
            {abierto ? 'Ocultar detalle' : 'Ver reclamo y borrador'}
          </button>
        </TableCell>

        <TableCell className="align-top">
          <SolicitudActions
            solicitud={solicitud}
            enCurso={enCurso}
            bloqueado={bloqueado}
            onCambio={onCambio}
          />
        </TableCell>
      </TableRow>

      {abierto && (
        <TableRow
          id={idDetalle}
          className="border-stone-200 bg-stone-50/60 hover:bg-stone-50/60"
        >
          <TableCell colSpan={6} className="whitespace-normal p-0">
            <div className="grid gap-5 border-l-4 border-stone-900 px-4 py-4 md:grid-cols-2">
              <section aria-label="Reclamo original del ciudadano">
                <h4 className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500">
                  Reclamo original — segundo plano
                </h4>
                <p className="border-l-2 border-stone-300 pl-3 text-sm italic text-stone-500">
                  «{solicitud.textoLibre}»
                </p>
              </section>

              <section aria-label="Borrador de resolución propuesto por la IA">
                <h4 className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500">
                  Borrador de resolución — propuesta IA
                </h4>
                {solicitud.borradorResolucion ? (
                  <p className="rounded-2xl border border-stone-200 bg-white p-3 font-mono text-xs leading-relaxed text-stone-700">
                    {solicitud.borradorResolucion}
                  </p>
                ) : (
                  <p className="text-sm text-stone-500">
                    Sin borrador disponible para este caso.
                  </p>
                )}
              </section>
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
  );
}
