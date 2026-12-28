const MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function toLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Fecha "2026-11-01" o "2026-11-01 00:00:00" -> "2026-11-01". */
export function toDateKey(value: string | null | undefined): string {
  return value ? String(value).slice(0, 10) : '';
}

/** Periodo legible en español a partir de una fecha: "Noviembre 2026". */
export function formatPeriodLabel(value: string | null | undefined): string {
  const key = toDateKey(value);
  const [year, month] = key.split('-').map(Number);
  if (!year || !month || month < 1 || month > 12) {
    return key;
  }
  return `${MONTHS[month - 1]} ${year}`;
}

/** Último día del mes de la fecha indicada en formato AAAA-MM-DD. */
export function lastDayOfMonth(value: string | null | undefined): string {
  const key = toDateKey(value);
  const [year, month] = key.split('-').map(Number);
  if (!year || !month || month < 1 || month > 12) {
    return '';
  }
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${String(year).padStart(4, '0')}-${pad(month)}-${pad(lastDay)}`;
}

/** Comprueba que el texto sea una fecha real en formato AAAA-MM-DD. */
export function isValidDateKey(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** Fecha de hoy en la zona local del servidor (AAAA-MM-DD). */
export function todayKey(now = new Date()): string {
  return toLocalDateKey(now);
}

/** Primer día del mes actual en la zona local del servidor (AAAA-MM-DD). */
export function firstDayOfMonthKey(now = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;
}

/** Último día del mes anterior en la zona local del servidor (AAAA-MM-DD). */
export function lastDayOfPreviousMonthKey(now = new Date()): string {
  return toLocalDateKey(new Date(now.getFullYear(), now.getMonth(), 0));
}

/** Convierte un periodo AAAA-MM en rango inclusivo de fechas. */
export function periodToDateRange(period: string): { fromDate: string; toDate: string } {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(period);
  if (!match) {
    throw new Error('El periodo debe tener formato AAAA-MM.');
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    fromDate: `${match[1]}-${match[2]}-01`,
    toDate: `${match[1]}-${match[2]}-${pad(lastDay)}`,
  };
}

/**
 * Combina rangos de fechas con intersección (máximo inicio, mínimo fin).
 * Devuelve null si el rango resultante es imposible.
 */
export function combineDateRanges(
  ranges: ReadonlyArray<{ fromDate?: string; toDate?: string }>,
): { fromDate?: string; toDate?: string } | null {
  const fromDates = ranges
    .map((range) => range.fromDate)
    .filter((value): value is string => Boolean(value))
    .sort();
  const toDates = ranges
    .map((range) => range.toDate)
    .filter((value): value is string => Boolean(value))
    .sort();

  const fromDate = fromDates.at(-1);
  const toDate = toDates[0];

  if (fromDate && toDate && fromDate > toDate) {
    return null;
  }

  return {
    ...(fromDate ? { fromDate } : {}),
    ...(toDate ? { toDate } : {}),
  };
}
