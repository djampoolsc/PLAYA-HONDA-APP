import { randomInt } from 'node:crypto';

/** Alfabeto sin caracteres ambiguos (I, O, 0, 1). */
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 12;

export const VISITOR_CODE_PREFIX = 'PH-VIS-';

/** Genera un código de autorización aleatorio y seguro para el QR del invitado. */
export function generateAuthorizationCode(): string {
  let code = '';
  for (let index = 0; index < CODE_LENGTH; index += 1) {
    code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  }
  return `${VISITOR_CODE_PREFIX}${code}`;
}

/** Normaliza el código recibido del lector QR antes de buscarlo. */
export function normalizeAuthorizationCode(value: string): string {
  return value.trim().toUpperCase();
}
