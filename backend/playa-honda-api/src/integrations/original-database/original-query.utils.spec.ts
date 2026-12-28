import { describe, expect, it } from 'vitest';

import {
  assertOptionalDateKey,
  escapeLikePattern,
  normalizeCodes,
  normalizeLimit,
  normalizeOffset,
  placeholders,
  toFiniteNumber,
  toNormalizedCode,
  toNullableNumber,
  toNullableText,
} from './original-query.utils.js';

describe('Utilidades de consulta a la base original', () => {
  it('normaliza límite y desplazamiento con topes seguros', () => {
    expect(normalizeLimit(undefined)).toBe(50);
    expect(normalizeLimit(0)).toBe(1);
    expect(normalizeLimit(25.9)).toBe(25);
    expect(normalizeLimit(1000)).toBe(100);
    expect(normalizeLimit(Number.NaN)).toBe(50);
    expect(normalizeOffset(undefined)).toBe(0);
    expect(normalizeOffset(-5)).toBe(0);
    expect(normalizeOffset(12.7)).toBe(12);
  });

  it('convierte números y textos de MySQL sin romper ceros a la izquierda', () => {
    expect(toFiniteNumber('600.00')).toBe(600);
    expect(toFiniteNumber('no-numero')).toBe(0);
    expect(toFiniteNumber(null)).toBe(0);
    expect(toNullableNumber('11396.80')).toBe(11396.8);
    expect(toNullableNumber('')).toBeNull();
    expect(toNullableNumber(undefined)).toBeNull();
    expect(toNullableText('  07316162  ')).toBe('07316162');
    expect(toNullableText('   ')).toBeNull();
    expect(toNullableText(null)).toBeNull();
    expect(toNormalizedCode('  Activo ')).toBe('activo');
  });

  it('normaliza códigos y genera marcadores parametrizados', () => {
    expect(normalizeCodes([' 103 ', '', '104', '103'])).toEqual(['103', '104']);
    expect(normalizeCodes([])).toEqual([]);
    expect(placeholders(3)).toBe('?, ?, ?');
  });

  it('escapa comodines de LIKE con el carácter !', () => {
    expect(escapeLikePattern('100%_!')).toBe('100!%!_!!');
    expect(escapeLikePattern("' OR 1=1 --")).toBe("' OR 1=1 --");
  });

  it('valida fechas opcionales en formato AAAA-MM-DD', () => {
    expect(assertOptionalDateKey(undefined, 'fromDate')).toBeUndefined();
    expect(assertOptionalDateKey('2026-11-01', 'fromDate')).toBe('2026-11-01');
    expect(() => assertOptionalDateKey('01-11-2026', 'fromDate')).toThrow(/AAAA-MM-DD/);
    expect(() => assertOptionalDateKey('2026-02-30', 'toDate')).toThrow(/no es una fecha válida/);
  });
});
