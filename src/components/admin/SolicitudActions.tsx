// Feedback (Norman): el botón protagonista muta con el estado del caso.
// Pendiente → botón sólido de aprobación; gestionado → sello "Aprobada"
// + acción fantasma de reversa (el sistema permite deshacer).

import { LoaderCircle, Stamp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EstadoBadge } from '@/components/shared/EstadoBadge';
import type { Estado, Solicitud } from '@/lib/types';

interface Props {
  solicitud: Solicitud;
  enCurso: boolean;   // esta fila es la que está guardando
  bloqueado: boolean; // hay una petición en curso (deshabilita la grilla)
  onCambio: (id: string, estado: Estado) => void;
}

export function SolicitudActions({ solicitud, enCurso, bloqueado, onCambio }: Props) {
  const { id, estado } = solicitud;

  if (estado === 'pendiente') {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          disabled={bloqueado}
          aria-busy={enCurso}
          onClick={() => onCambio(id, 'aprobada')}
          className="min-w-[172px] bg-stone-900 text-stone-50 hover:bg-stone-800"
        >
          {enCurso ? (
            <LoaderCircle aria-hidden="true" className="animate-spin" />
          ) : (
            <Stamp aria-hidden="true" />
          )}
          {enCurso ? 'Guardando…' : 'Aprobar resolución'}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={bloqueado}
          onClick={() => onCambio(id, 'rechazada')}
          className="border-stone-300 bg-white text-stone-600 hover:bg-stone-100 hover:text-stone-900"
        >
          Rechazar
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <EstadoBadge estado={estado} />
      <Button
        type="button"
        size="sm"
        variant="ghost"
        disabled={bloqueado}
        onClick={() => onCambio(id, 'pendiente')}
        className="text-stone-500 hover:text-stone-900"
      >
        Volver a pendiente
      </Button>
    </div>
  );
}
