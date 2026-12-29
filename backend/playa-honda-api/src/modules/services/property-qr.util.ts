/** Prefijo que puede llevar el QR impreso de una propiedad. */
export const PROPERTY_QR_PREFIX = 'PH-PROP:';

/**
 * Normaliza el texto leído del QR de propiedad.
 * Acepta el código solo ("145") o con prefijo ("PH-PROP:145").
 */
export function normalizePropertyQr(value: string): string {
  const trimmed = value.trim();
  if (trimmed.toUpperCase().startsWith(PROPERTY_QR_PREFIX)) {
    return trimmed.slice(PROPERTY_QR_PREFIX.length).trim();
  }
  return trimmed;
}
