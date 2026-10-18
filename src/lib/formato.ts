// Formato compartido de folios: fechas y horas en español (es-CL).

const FORMATO_FECHA = new Intl.DateTimeFormat('es-CL', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const FORMATO_HORA = new Intl.DateTimeFormat('es-CL', {
  hour: '2-digit',
  minute: '2-digit',
});

function aFecha(iso: string): Date | null {
  const fecha = new Date(iso);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

/** "14-10-2026" a partir de un ISO; devuelve el texto crudo si es inválido. */
export function formatearFecha(iso: string): string {
  const fecha = aFecha(iso);
  return fecha ? FORMATO_FECHA.format(fecha) : iso;
}

/** "05:15" a partir de un ISO; cadena vacía si es inválido. */
export function formatearHora(iso: string): string {
  const fecha = aFecha(iso);
  return fecha ? FORMATO_HORA.format(fecha) : '';
}
