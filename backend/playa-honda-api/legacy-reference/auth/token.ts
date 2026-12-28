import { createHmac, timingSafeEqual } from 'node:crypto';

import { config } from '../config.js';

export interface TokenPayload {
  /** id_propietario */
  sub: number;
  /** Marca de tiempo de expiración en segundos. */
  exp: number;
}

function sign(data: string): string {
  return createHmac('sha256', config.authSecret).update(data).digest('base64url');
}

export function signToken(ownerId: number): string {
  const payload: TokenPayload = {
    sub: ownerId,
    exp: Math.floor(Date.now() / 1000) + config.tokenTtlSeconds,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${body}.${sign(body)}`;
}

export function verifyToken(token: string): TokenPayload | null {
  const [body, signature] = token.split('.');
  if (!body || !signature) {
    return null;
  }
  const expected = sign(body);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TokenPayload;
    if (!payload || typeof payload.sub !== 'number' || payload.exp * 1000 < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
