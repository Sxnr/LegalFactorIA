// Feedback (Norman): el botón protagonista muta con el estado del caso.
// Pendiente → botón sólido de aprobación; gestionado → sello "Aprobada"
// + acción fantasma de reversa (el sistema permite deshacer).

import { LoaderCircle, PenLine, Stamp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EstadoBadge } from '@/components/shared/EstadoBadge';
import type { Estado, Solicitud } from '@/lib/types';

interface Props {
  solicitud: Solicitud;
  enCurso: boolean;   // esta fila es la que está guardando
  bloqueado: boolean; // hay una petición en curso (deshabilita la grilla)
  // Por qué no se puede aprobar todavía (resolución vacía o fuera de largo); null si se puede.
  motivoBloqueo: string | null;
  onRedactar: () => void; // abre el expediente con el foco en el editor
  onCambio: (id: string, estado: Estado) => void;
}

export function SolicitudActions({
  solicitud,
  enCurso,
  bloqueado,
  motivoBloqueo,
  onRedactar,
  onCambio,
}: Props) {
  const { id, estado } = solicitud;

  if (estado === 'pendiente') {
    // Triaje manual sin resolución válida: la acción protagonista es redactarla.
    const debeRedactar = solicitud.triajeManual === true && motivoBloqueo !== null;
    return (
      <div className="flex flex-wrap items-center gap-2">
        {debeRedactar ? (
          <Button
            type="button"
            size="sm"
            disabled={bloqueado}
            onClick={onRedactar}
            title={motivoBloqueo}
            className="min-w-[172px] bg-stone-900 text-stone-50 hover:bg-stone-800"
          >
            <PenLine aria-hidden="true" />
            Redactar resolución
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            disabled={bloqueado || motivoBloqueo !== null}
            aria-busy={enCurso}
            title={motivoBloqueo ?? undefined}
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
        )}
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
