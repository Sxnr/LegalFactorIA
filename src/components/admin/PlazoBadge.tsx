// Semáforo del plazo legal (art. 11): 30 días corridos desde el ingreso.
// Los días restantes los calcula el backend en hora de Chile; aquí solo se leen.
// Tinta, no pintura: la urgencia sigue siendo el único bloque de color de la
// fila, así que el plazo se marca con el filete izquierdo y el tono del texto.

import { cn } from '@/lib/utils';
import { formatearDiaMes } from '@/lib/formato';
import type { Estado, PlazoLegal } from '@/lib/types';

const LIMITE_ROJO = 5;
const LIMITE_AMBAR = 10;

type Tramo = 'vencido' | 'rojo' | 'ambar' | 'holgado' | 'cerrado';

const CLASES: Record<Tramo, string> = {
  vencido: 'border-l-red-800 bg-red-50 text-red-900 font-bold',
  rojo: 'border-l-red-700 text-red-800 font-bold',
  ambar: 'border-l-amber-500 text-amber-900 font-semibold',
  holgado: 'border-l-stone-300 text-stone-600',
  cerrado: 'border-l-stone-200 text-stone-400',
};

function tramoDe(plazo: PlazoLegal, estado: Estado): Tramo {
  if (estado !== 'pendiente') return 'cerrado';
  if (plazo.diasRestantes < 0) return 'vencido';
  if (plazo.diasRestantes <= LIMITE_ROJO) return 'rojo';
  if (plazo.diasRestantes <= LIMITE_AMBAR) return 'ambar';
  return 'holgado';
}

function textoRestante(dias: number): string {
  if (dias < 0) return `vencido hace ${-dias} d`;
  if (dias === 0) return 'vence hoy';
  return `quedan ${dias} d`;
}

interface Props {
  plazo: PlazoLegal;
  estado: Estado;
  className?: string;
}

export function PlazoBadge({ plazo, estado, className }: Props) {
  const tramo = tramoDe(plazo, estado);
  const vence = formatearDiaMes(plazo.venceEl);
  return (
    <span
      data-tramo={tramo}
      title={`${plazo.diasCorridos} días corridos desde el ingreso (${plazo.articuloPlazo}); prorrogable una vez por ${plazo.prorrogableDias} días.`}
      className={cn(
        'mt-1.5 block border-l-2 pl-1.5 font-mono text-[11px] leading-tight tabular-nums',
        CLASES[tramo],
        className,
      )}
    >
      {tramo === 'cerrado' ? (
        <>Plazo cerrado · vencía {vence}</>
      ) : (
        <>
          Vence {vence} · {textoRestante(plazo.diasRestantes)}
        </>
      )}
    </span>
  );
}
