// Clasificación legal ARCO+ (README §4.2): chip neutro en tinta, sin color,
// para que no compita con la urgencia.

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { TipoDerecho } from '@/lib/types';

const ETIQUETAS: Record<TipoDerecho, string> = {
  acceso: 'Acceso',
  rectificacion: 'Rectificación',
  cancelacion: 'Cancelación',
  oposicion: 'Oposición',
  portabilidad: 'Portabilidad',
};

interface Props {
  tipo: TipoDerecho;
  className?: string;
}

export function DerechoBadge({ tipo, className }: Props) {
  return (
    <Badge
      variant="outline"
      className={cn(
        'border-stone-300 bg-stone-50 font-mono text-[10px] uppercase tracking-[0.15em] text-stone-700 hover:bg-stone-50',
        className,
      )}
    >
      {ETIQUETAS[tipo]}
    </Badge>
  );
}
