import { describe, expect, it } from 'vitest';

import {
  generateAuthorizationCode,
  normalizeAuthorizationCode,
  VISITOR_CODE_PREFIX,
} from './visitor-code.util.js';

describe('Código de autorización de invitados', () => {
  it('genera códigos con prefijo y longitud fijos', () => {
    const code = generateAuthorizationCode();
    expect(code.startsWith(VISITOR_CODE_PREFIX)).toBe(true);
    expect(code).toMatch(/^PH-VIS-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{12}$/);
  });

  it('no repite códigos en una generación consecutiva', () => {
    const codes = new Set(Array.from({ length: 200 }, () => generateAuthorizationCode()));
    expect(codes.size).toBe(200);
  });

  it('normaliza espacios y minúsculas', () => {
    expect(normalizeAuthorizationCode('  ph-vis-abcd  ')).toBe('PH-VIS-ABCD');
  });
});
