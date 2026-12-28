import { describe, expect, it } from 'vitest';

import type { OriginalServiceReadingRecord } from '../../integrations/original-database/original-database.types.js';
import { toUtilityReadingDto } from './services.mapper.js';

const base: OriginalServiceReadingRecord = {
  id: 6266,
  propertyCode: '103',
  readingDate: '2026-10-01',
  electricity: {
    amount: 40.5,
    readingStart: 11396.8,
    readingEnd: 11396.9,
    consumption: 0.1,
    costPerUnit: 0.75,
  },
  water: {
    amount: 96.95,
    readingStart: 1002.57,
    readingEnd: 1014.68,
    consumption: 12.11,
    costPerUnit: 8,
  },
  internetAmount: 0,
  paidAmount: 137.45,
  paidAt: '2026-11-12 00:00:00',
  notes: 'Lectura verificada',
  createdAt: null,
  updatedAt: null,
};

describe('Mapper de lecturas de servicios', () => {
  it('mapea una lectura de agua con los valores de la base original', () => {
    expect(toUtilityReadingDto(base, 'water')).toEqual({
      id: 'water-6266',
      utility: 'water',
      propertyCode: '103',
      period: 'Octubre 2026',
      monthKey: '2026-10',
      readingDate: '2026-10-01',
      previousReading: 1002.57,
      currentReading: 1014.68,
      consumption: 12.11,
      amount: 96.95,
      costPerUnit: 8,
      internetAmount: 0,
      paidAmount: 137.45,
      paidAt: '2026-11-12',
      status: 'validada',
      note: 'Lectura verificada',
    });
  });

  it('mapea electricidad y completa la lectura final con el consumo', () => {
    const pending: OriginalServiceReadingRecord = {
      ...base,
      paidAmount: 0,
      paidAt: null,
      notes: null,
      electricity: {
        amount: null,
        readingStart: 100,
        readingEnd: null,
        consumption: 5.5,
        costPerUnit: null,
      },
    };
    const dto = toUtilityReadingDto(pending, 'electricity');
    expect(dto.id).toBe('electricity-6266');
    expect(dto.utility).toBe('electricity');
    expect(dto.previousReading).toBe(100);
    expect(dto.currentReading).toBe(105.5);
    expect(dto.consumption).toBe(5.5);
    expect(dto.status).toBe('pendiente');
    expect('note' in dto).toBe(false);
  });

  it('calcula el consumo con la diferencia de lecturas si falta en la base', () => {
    const withoutConsumption: OriginalServiceReadingRecord = {
      ...base,
      paidAmount: 0,
      paidAt: null,
      water: {
        amount: null,
        readingStart: 998.68,
        readingEnd: 1000.11,
        consumption: null,
        costPerUnit: null,
      },
    };
    const dto = toUtilityReadingDto(withoutConsumption, 'water');
    expect(dto.previousReading).toBe(998.68);
    expect(dto.currentReading).toBe(1000.11);
    expect(dto.consumption).toBe(1.43);
  });
});
