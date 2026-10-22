// Salida del acta firmada: copiarla al portapapeles o descargarla como .txt.
// Feedback (Norman): el botón confirma en el lugar, sin modales.

import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { construirActa, nombreActa } from '@/lib/acta';
import type { Solicitud } from '@/lib/types';

type EstadoCopia = 'listo' | 'copiada' | 'error';

export function ActaAcciones({ solicitud }: { solicitud: Solicitud }) {
  const [copia, setCopia] = useState<EstadoCopia>('listo');

  async function copiar() {
    try {
      await navigator.clipboard.writeText(construirActa(solicitud));
      setCopia('copiada');
    } catch {
      setCopia('error'); // portapapeles bloqueado: queda la descarga
    }
  }

  function descargar() {
    const archivo = new Blob([construirActa(solicitud)], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombreActa(solicitud);
    enlace.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-dashed border-stone-300 pt-3">
      <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500">
        Acta
      </span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={copiar}
        className="border-stone-300 bg-white text-stone-800 hover:bg-stone-100"
      >
        {copia === 'copiada' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {copia === 'copiada' ? 'Acta copiada' : 'Copiar acta'}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={descargar}
        className="border-stone-300 bg-white text-stone-800 hover:bg-stone-100"
      >
        <Download aria-hidden="true" />
        Descargar {nombreActa(solicitud)}
      </Button>
      <span role="status" className="font-mono text-[11px] text-stone-500">
        {copia === 'error' ? 'No se pudo copiar; usa la descarga.' : ''}
      </span>
    </div>
  );
}
