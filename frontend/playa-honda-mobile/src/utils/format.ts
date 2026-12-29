import type { User } from '../types/auth';

export function getFullName(user: Pick<User, 'firstName' | 'lastName'>): string {
  return `${user.firstName} ${user.lastName}`.trim();
}

export function getInitials(firstName: string, lastName: string): string {
  const first = firstName.trim().charAt(0);
  const second = lastName.trim().charAt(0);
  return `${first}${second}`.toUpperCase();
}

/** Importe en soles, por ejemplo: "S/ 320.00". */
export function formatCurrency(amount: number, locale = 'es-PE', currency = 'PEN'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

/** Número con hasta 2 decimales, por ejemplo: "14.12". */
export function formatNumber(
  value: number | null | undefined,
  options: { maximumFractionDigits?: number; minimumFractionDigits?: number } = {},
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }
  return new Intl.NumberFormat('es-PE', {
    maximumFractionDigits: options.maximumFractionDigits ?? 2,
    minimumFractionDigits: options.minimumFractionDigits ?? 0,
  }).format(value);
}

/** Redondea a 2 decimales para evitar errores de coma flotante. */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Convierte una fecha ISO en Date local. Las fechas sin hora se toman como día local. */
export function parseDate(value: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
  }
  return new Date(value);
}

/** Fecha corta, por ejemplo: "22 dic 2026". */
export function formatShortDate(value: string, locale = 'es-PE'): string {
  const date = parseDate(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' })
    .format(date)
    .replace('.', '');
}

/** Fecha y hora cortas, por ejemplo: "24 dic · 08:15". */
export function formatShortDateTime(value: string, locale = 'es-PE'): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  const day = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(date).replace('.', '');
  const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hour12: false }).format(date);
  return `${day} · ${time}`;
}

/** Mes corto a partir de una clave AAAA-MM, por ejemplo: "Dic". */
export function formatMonthShort(monthKey: string, locale = 'es-PE'): string {
  const [year, month] = monthKey.split('-').map(Number);
  if (!year || !month) {
    return monthKey;
  }
  const label = new Intl.DateTimeFormat(locale, { month: 'short' })
    .format(new Date(year, month - 1, 1))
    .replace('.', '');
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Fecha larga en español, por ejemplo: "Miércoles, 24 de diciembre de 2026". */
export function formatLongDate(date: Date = new Date(), locale = 'es-PE'): string {
  const formatted = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

/** Fecha larga en minúsculas para usar dentro de una oración, por ejemplo: "martes 29 de diciembre de 2026". */
export function formatLongDateSentence(value: string, locale = 'es-PE'): string {
  const label = formatLongDate(parseDate(value), locale).replace(',', '');
  return label.charAt(0).toLowerCase() + label.slice(1);
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** Fecha local de hoy en formato AAAA-MM-DD. */
export function getTodayKey(reference: Date = new Date()): string {
  return `${reference.getFullYear()}-${pad2(reference.getMonth() + 1)}-${pad2(reference.getDate())}`;
}
