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

// Artículo de la Ley 19.628 (modificada por la Ley 21.719) que regula cada derecho.
export const ARTICULOS: Record<TipoDerecho, string> = {
  acceso: 'art. 5',
  rectificacion: 'art. 6',
  cancelacion: 'art. 7',
  oposicion: 'art. 8',
  portabilidad: 'art. 9',
};

interface Props {
  tipo: TipoDerecho;
  className?: string;
}

export function DerechoBadge({ tipo, className }: Props) {
  return (
    <Badge
      variant="outline"
      title={`Derecho de ${ETIQUETAS[tipo].toLowerCase()} · ${ARTICULOS[tipo]} de la Ley 19.628 (mod. Ley 21.719)`}
      className={cn(
        'border-stone-300 bg-stone-50 font-mono text-[10px] uppercase tracking-[0.15em] text-stone-700 hover:bg-stone-50',
        className,
      )}
    >
      {ETIQUETAS[tipo]}
    </Badge>
  );
}
