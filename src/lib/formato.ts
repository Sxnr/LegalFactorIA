// Formato compartido de folios: fechas y horas en español (es-CL), siempre en
// hora de Chile (America/Santiago), la misma zona con que el backend calcula
// los plazos. Así la bitácora y el vencimiento no dependen del reloj del equipo.

const ZONA_CHILE = 'America/Santiago';

const FORMATO_FECHA = new Intl.DateTimeFormat('es-CL', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: ZONA_CHILE,
});

const FORMATO_DIA_MES = new Intl.DateTimeFormat('es-CL', {
  day: '2-digit',
  month: '2-digit',
  timeZone: ZONA_CHILE,
});

const FORMATO_HORA = new Intl.DateTimeFormat('es-CL', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: ZONA_CHILE,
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

/** "14-10" (día y mes) a partir de un ISO; texto crudo si es inválido. */
export function formatearDiaMes(iso: string): string {
  const fecha = aFecha(iso);
  if (!fecha) return iso;
  const partes = FORMATO_DIA_MES.formatToParts(fecha);
  const parte = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? '';
  return `${parte('day')}-${parte('month')}`;
}

/** "17:15" (24 h, hora de Chile) a partir de un ISO; cadena vacía si es inválido. */
export function formatearHora(iso: string): string {
  const fecha = aFecha(iso);
  return fecha ? FORMATO_HORA.format(fecha) : '';
}
