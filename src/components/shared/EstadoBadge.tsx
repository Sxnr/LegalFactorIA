// Estado del caso: monocromo a propósito. El color en esta interfaz es
// monopolio de la urgencia; aquí manda la tinta (el sello de oficina).

import { Check, Clock3, X, type LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { Estado } from '@/lib/types';

const ETIQUETAS: Record<Estado, string> = {
  pendiente: 'Pendiente',
  aprobada: 'Aprobada',
  rechazada: 'Rechazada',
};

const ESTILOS: Record<Estado, { clase: string; Icono: LucideIcon }> = {
  pendiente: {
    clase: 'bg-white text-stone-600 border-stone-400 hover:bg-white',
    Icono: Clock3,
  },
  aprobada: {
    clase: 'bg-stone-900 text-stone-50 border-stone-900 hover:bg-stone-900',
    Icono: Check,
  },
  rechazada: {
    clase: 'bg-white text-stone-500 border-stone-300 hover:bg-white',
    Icono: X,
  },
};

interface Props {
  estado: Estado;
  className?: string;
}

export function EstadoBadge({ estado, className }: Props) {
  const { clase, Icono } = ESTILOS[estado];

  return (
    <Badge variant="outline" className={cn('font-mono uppercase tracking-wider', clase, className)}>
      <Icono aria-hidden="true" className="size-3" />
      {ETIQUETAS[estado]}
    </Badge>
  );
}
