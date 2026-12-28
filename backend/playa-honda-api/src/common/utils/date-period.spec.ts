import { describe, expect, it } from 'vitest';

import {
  combineDateRanges,
  firstDayOfMonthKey,
  formatPeriodLabel,
  lastDayOfMonth,
  lastDayOfPreviousMonthKey,
  periodToDateRange,
  toDateKey,
  todayKey,
} from './date-period.js';

describe('Utilidades de fechas y periodos', () => {
  it('convierte fechas y periodos legibles', () => {
    expect(toDateKey('2026-11-01 00:00:00')).toBe('2026-11-01');
    expect(toDateKey(null)).toBe('');
    expect(formatPeriodLabel('2026-11-01')).toBe('Noviembre 2026');
    expect(formatPeriodLabel('')).toBe('');
  });

  it('calcula el último día del mes', () => {
    expect(lastDayOfMonth('2026-02-01')).toBe('2026-02-28');
    expect(lastDayOfMonth('2024-02-10')).toBe('2024-02-29');
    expect(lastDayOfMonth('2026-12-01')).toBe('2026-12-31');
    expect(lastDayOfMonth(null)).toBe('');
  });

  it('convierte periodos AAAA-MM en rangos de fechas', () => {
    expect(periodToDateRange('2026-02')).toEqual({
      fromDate: '2026-02-01',
      toDate: '2026-02-28',
    });
    expect(periodToDateRange('2026-12')).toEqual({
      fromDate: '2026-12-01',
      toDate: '2026-12-31',
    });
    expect(() => periodToDateRange('2026-13')).toThrow(/AAAA-MM/);
  });

  it('calcula claves locales del mes actual y del mes anterior', () => {
    const now = new Date(2026, 11, 25, 10, 30, 0);
    expect(todayKey(now)).toBe('2026-12-25');
    expect(firstDayOfMonthKey(now)).toBe('2026-12-01');
    expect(lastDayOfPreviousMonthKey(now)).toBe('2026-11-30');

    const january = new Date(2026, 0, 15, 10, 30, 0);
    expect(firstDayOfMonthKey(january)).toBe('2026-01-01');
    expect(lastDayOfPreviousMonthKey(january)).toBe('2025-12-31');
  });

  it('combina rangos de fechas por intersección', () => {
    expect(
      combineDateRanges([
        { fromDate: '2026-11-01', toDate: '2026-11-30' },
        { fromDate: '2026-10-01' },
      ]),
    ).toEqual({ fromDate: '2026-11-01', toDate: '2026-11-30' });
    expect(
      combineDateRanges([
        { fromDate: '2026-11-01', toDate: '2026-11-30' },
        { fromDate: '2026-12-01' },
      ]),
    ).toBeNull();
    expect(combineDateRanges([{}])).toEqual({});
  });
});
