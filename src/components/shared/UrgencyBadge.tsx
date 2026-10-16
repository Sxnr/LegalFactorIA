// Significante visual N.° 2 (Norman): la urgencia es el ÚNICO elemento con
// color de la interfaz (efecto Von Restorff). Codificación redundante:
// color + icono + texto, para que no dependa solo de la percepción del rojo.

import { ArrowDown, CircleDot, TriangleAlert, type LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { Urgencia } from '@/lib/types';

const SEMAFORO: Record<Urgencia, { etiqueta: string; clase: string; Icono: LucideIcon }> = {
  alta: {
    etiqueta: 'Alta',
    clase: 'bg-red-800 text-red-50 border-red-900/50 hover:bg-red-800',
    Icono: TriangleAlert,
  },
  media: {
    etiqueta: 'Media',
    clase: 'bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-100',
    Icono: CircleDot,
  },
  baja: {
    etiqueta: 'Baja',
    clase: 'bg-stone-200 text-stone-700 border-stone-300 hover:bg-stone-200',
    Icono: ArrowDown,
  },
};

interface Props {
  urgencia: Urgencia;
  className?: string;
}

export function UrgencyBadge({ urgencia, className }: Props) {
  const { etiqueta, clase, Icono } = SEMAFORO[urgencia];

  return (
    <Badge
      className={cn('font-mono uppercase tracking-wider', clase, className)}
      aria-label={`Urgencia ${etiqueta}`}
    >
      <Icono aria-hidden="true" className="size-3" />
      {etiqueta}
    </Badge>
  );
}
