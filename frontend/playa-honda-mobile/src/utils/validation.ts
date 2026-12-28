const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DNI_REGEX = /^\d{8}$/;
const PROPERTY_REGEX = /^[A-Za-z0-9][A-Za-z0-9\s-]{1,14}$/;
const DOCUMENT_REGEX = /^[A-Za-z0-9-]{6,12}$/;

export function isEmail(value: string): boolean {
  return EMAIL_REGEX.test(value.trim());
}

/** Usuario de acceso a la intranet, por ejemplo: aguilarfc. */
export function isUsername(value: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9._-]{2,49}$/.test(value.trim());
}

export function isDni(value: string): boolean {
  return DNI_REGEX.test(value.trim());
}

/** DNI de 8 dígitos o documento de 6 a 12 letras, números o guiones (por ejemplo, CE-004512). */
export function isDocument(value: string): boolean {
  const trimmed = value.trim();
  return DNI_REGEX.test(trimmed) || DOCUMENT_REGEX.test(trimmed);
}

/** Acepta teléfonos con espacios, guiones, paréntesis y el signo +. */
export function isPhone(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

/** Número de propiedad o lote, por ejemplo: PH-128, Lote 12, MZ-A 5. */
export function isPropertyNumber(value: string): boolean {
  return PROPERTY_REGEX.test(value.trim());
}

/** Mínimo 8 caracteres, con al menos una letra y un número. */
export function isStrongPassword(value: string): boolean {
  return value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value);
}
