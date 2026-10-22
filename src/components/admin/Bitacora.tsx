// Bitácora del expediente: cada paso queda anotado con fecha y hora de Chile,
// como el libro de registro de una oficina de partes. Solo lectura.

import { formatearFecha, formatearHora } from '@/lib/formato';
import type { EventoBitacora, EventoBitacoraTipo } from '@/lib/types';

const ETIQUETAS: Record<EventoBitacoraTipo, string> = {
  recibida: 'Solicitud recibida',
  pii_enmascarada: 'Datos personales enmascarados antes de la IA',
  triaje_ia: 'Triaje IA',
  triaje_manual: 'Sin triaje IA: pasa a triaje manual',
  aprobada: 'Resolución aprobada por el Oficial',
  rechazada: 'Solicitud rechazada por el Oficial',
  reabierta: 'Expediente reabierto',
};

const RESOLUCIONES: EventoBitacoraTipo[] = ['aprobada', 'rechazada', 'reabierta'];

export function Bitacora({ eventos }: { eventos: EventoBitacora[] }) {
  return (
    <section aria-label="Bitácora del expediente">
      <h4 className="mb-2 font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500">
        Bitácora · hora de Chile
      </h4>
      <ol className="space-y-1.5 border-l border-stone-300 pl-3">
        {eventos.map((evento, indice) => (
          <li
            key={`${evento.evento}-${indice}`}
            className="relative font-mono text-[11px] leading-snug"
          >
            <span
              aria-hidden="true"
              className={`absolute -left-[16.5px] top-[5px] size-1.5 rounded-full ${
                RESOLUCIONES.includes(evento.evento) ? 'bg-stone-900' : 'bg-stone-400'
              }`}
            />
            <time dateTime={evento.en} className="tabular-nums text-stone-500">
              {formatearFecha(evento.en)} · {formatearHora(evento.en)}
            </time>{' '}
            <span
              className={
                RESOLUCIONES.includes(evento.evento)
                  ? 'font-semibold text-stone-900'
                  : 'text-stone-700'
              }
            >
              {ETIQUETAS[evento.evento] ?? evento.evento}
            </span>
            {evento.detalle && <span className="text-stone-500"> — {evento.detalle}</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}
