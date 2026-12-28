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

/** Fecha del tipo "2026-11-01" o "2026-11-01 00:00:00" -> "2026-11-01". */
export function toDateKey(value: string | null | undefined): string {
  return value ? String(value).slice(0, 10) : '';
}

/** Periodo legible a partir de una fecha, por ejemplo: "Noviembre 2026". */
export function formatPeriod(value: string | null | undefined): string {
  const key = toDateKey(value);
  const [year, month] = key.split('-').map(Number);
  if (!year || !month || month < 1 || month > 12) {
    return key;
  }
  return `${MONTHS[month - 1]} ${year}`;
}

/** Último día del mes de la fecha indicada, en formato AAAA-MM-DD. */
export function lastDayOfMonth(value: string | null | undefined): string {
  const key = toDateKey(value);
  const [year, month] = key.split('-').map(Number);
  if (!year || !month) {
    return key;
  }
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
}

/** Fecha de hoy en formato AAAA-MM-DD (zona local del servidor). */
export function todayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/** Hora HH:mm a partir de un datetime de MySQL. */
export function toTimeKey(value: string | null | undefined): string {
  if (!value) {
    return '';
  }
  const text = String(value);
  const match = /(\d{2}):(\d{2})/.exec(text.slice(10));
  return match ? `${match[1]}:${match[2]}` : '';
}
