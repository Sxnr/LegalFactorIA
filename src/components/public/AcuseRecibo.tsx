// Acuse de recibo: el feedback final del ciudadano. El "sello" de oficina
// certifica que el papel entró al sistema; la respuesta llega de una persona.

import { Check, Clock3, FileText } from 'lucide-react';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { DerechoBadge } from '@/components/shared/DerechoBadge';
import { EstadoBadge } from '@/components/shared/EstadoBadge';
import { UrgencyBadge } from '@/components/shared/UrgencyBadge';
import { formatearFecha, formatearHora } from '@/lib/formato';
import type { Solicitud } from '@/lib/types';

const PASOS = [
  { etapa: 'Recibido', estado: 'completado' },
  { etapa: 'Revisión humana', estado: 'actual' },
  { etapa: 'Respuesta', estado: 'pendiente' },
] as const;

export function AcuseRecibo({ solicitud }: { solicitud: Solicitud }) {
  // Sin triaje IA no hay derecho ni urgencia que mostrar: lo decide una persona.
  const sinClasificar = solicitud.triajeManual === true || solicitud.tipoDerecho === null;
  return (
    <Card className="border border-stone-300 bg-white shadow-sm" aria-live="polite">
      <CardHeader className="border-b border-stone-800">
        <CardTitle className="flex items-center gap-2 font-mono text-sm uppercase tracking-[0.15em] text-stone-900">
          <FileText aria-hidden="true" className="size-4" />
          Acuse de recibo
        </CardTitle>
        <CardDescription className="text-stone-500">
          Comprobante de ingreso de tu solicitud ARCO+.
        </CardDescription>
        <CardAction>
          <span className="font-mono text-xs font-bold text-stone-900">
            N.° {solicitud.id}
          </span>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <div>
            <dt className="font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500">
              Fecha de ingreso
            </dt>
            <dd className="font-mono text-sm text-stone-900">
              {formatearFecha(solicitud.createdAt)} · {formatearHora(solicitud.createdAt)} hrs
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500">
              Estado
            </dt>
            <dd className="mt-0.5">
              <EstadoBadge estado={solicitud.estado} />
            </dd>
          </div>
          {sinClasificar ? (
            <div className="sm:col-span-2">
              <dt className="font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500">
                Clasificación
              </dt>
              <dd className="text-sm text-stone-900">
                En revisión por el equipo jurídico, que identificará el derecho
                ejercido al leer tu solicitud.
              </dd>
            </div>
          ) : (
            <>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500">
                  Derecho ejercido
                </dt>
                <dd className="mt-0.5">
                  <DerechoBadge tipo={solicitud.tipoDerecho} />
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500">
                  Urgencia asignada
                </dt>
                <dd className="mt-0.5">
                  <UrgencyBadge urgencia={solicitud.urgencia} />
                </dd>
              </div>
            </>
          )}
          {solicitud.plazo && (
            <div className="sm:col-span-2">
              <dt className="font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500">
                Plazo de respuesta
              </dt>
              <dd className="font-mono text-sm text-stone-900">
                hasta el {formatearFecha(solicitud.plazo.venceEl)} ·{' '}
                {solicitud.plazo.diasCorridos} días corridos desde el ingreso (art. 11)
              </dd>
            </div>
          )}
        </dl>

        <Separator className="bg-stone-200" />

        <div>
          <h3 className="mb-1 font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500">
            Objeto de la solicitud
          </h3>
          <p className="text-sm font-medium text-stone-900">{solicitud.resumen}</p>
        </div>

        <div className="flex flex-col items-start gap-5 border-t border-dashed border-stone-300 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-md text-xs leading-relaxed text-stone-500">
            Tu solicitud quedó en la cola del equipo jurídico. El Oficial de
            Cumplimiento revisará el caso y recibirás la respuesta por el canal
            registrado.
          </p>
          <div
            aria-hidden="true"
            className="-rotate-2 shrink-0 border-4 border-double border-stone-800 px-4 py-2 text-center"
          >
            <p className="font-mono text-sm font-bold uppercase tracking-[0.2em] text-stone-800">
              Recibido
            </p>
            <p className="font-mono text-[9px] uppercase tracking-[0.15em] text-stone-600">
              Pendiente de revisión humana
            </p>
          </div>
        </div>

        <ol className="grid gap-2 sm:grid-cols-3">
          {PASOS.map((paso, indice) => (
            <li
              key={paso.etapa}
              className="flex items-center gap-2 rounded-2xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs"
            >
              <span
                aria-hidden="true"
                className={`grid size-5 shrink-0 place-items-center rounded-full ${
                  paso.estado === 'completado'
                    ? 'bg-stone-900 text-stone-50'
                    : paso.estado === 'actual'
                      ? 'border border-stone-800 text-stone-800'
                      : 'border border-stone-300 text-stone-400'
                }`}
              >
                {paso.estado === 'completado' ? (
                  <Check className="size-3" />
                ) : paso.estado === 'actual' ? (
                  <Clock3 className="size-3" />
                ) : (
                  <span className="font-mono text-[10px]">{indice + 1}</span>
                )}
              </span>
              <span
                className={
                  paso.estado === 'pendiente'
                    ? 'text-stone-500'
                    : 'font-medium text-stone-800'
                }
              >
                {paso.etapa}
              </span>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
