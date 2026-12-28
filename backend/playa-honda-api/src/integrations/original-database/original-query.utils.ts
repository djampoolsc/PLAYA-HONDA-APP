export const DEFAULT_ORIGINAL_LIMIT = 50;
export const MAX_ORIGINAL_LIMIT = 100;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** Limita y normaliza el tamaño de página para consultas a la base original. */
export function normalizeLimit(value: number | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_ORIGINAL_LIMIT;
  }
  return Math.min(MAX_ORIGINAL_LIMIT, Math.max(1, Math.trunc(value)));
}

/** Normaliza el desplazamiento de paginación a un entero no negativo. */
export function normalizeOffset(value: number | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.trunc(value));
}

/** Convierte valores DECIMAL/INT de MySQL a número finito; usa 0 si no es válido. */
export function toFiniteNumber(value: unknown): number {
  if (value === null || value === undefined || value === '') {
    return 0;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Convierte valores numéricos opcionales de MySQL a número o null. */
export function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Recorta texto y convierte cadenas vacías en null. Conserva ceros a la izquierda. */
export function toNullableText(value: unknown): string | null {
  if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') {
    return null;
  }
  const text = String(value).trim();
  return text.length > 0 ? text : null;
}

/** Normaliza códigos de estado/tipo/moneda a minúsculas sin espacios. */
export function toNormalizedCode(value: unknown): string | null {
  const text = toNullableText(value);
  return text ? text.toLowerCase() : null;
}

/** Elimina vacíos y duplicados de una lista de códigos de propiedad. */
export function normalizeCodes(codes: readonly string[]): string[] {
  return [...new Set(codes.map((code) => code.trim()).filter((code) => code.length > 0))];
}

/** Escapa comodines de LIKE usando '!' como carácter de escape. */
export function escapeLikePattern(value: string): string {
  return value.replace(/[!%_]/g, '!$&');
}

/** Genera marcadores parametrizados (?, ?, ...) para una lista ya validada. */
export function placeholders(count: number): string {
  return Array.from({ length: count }, () => '?').join(', ');
}

/** Valida una fecha opcional en formato AAAA-MM-DD antes de enviarla como parámetro. */
export function assertOptionalDateKey(value: string | undefined, field: string): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    throw new Error(`El campo ${field} debe tener formato AAAA-MM-DD.`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error(`El campo ${field} no es una fecha válida.`);
  }
  return `${year}-${pad(month)}-${pad(day)}`;
}
