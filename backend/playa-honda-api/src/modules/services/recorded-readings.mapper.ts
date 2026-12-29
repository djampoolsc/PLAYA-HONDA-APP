import { toDateKey } from '../../common/utils/date-period.js';
import type { ServiceReading } from '../../database/app/entities/service-reading.entity.js';
import type {
  OriginalServiceReadingRecord,
  OriginalServiceUtilityRecord,
} from '../../integrations/original-database/original-database.types.js';
import type { ServiceReadingDto, ServiceReadingListItemDto } from './recorded-readings.types.js';

function toNullableNumber(value: string | number | null): number | null {
  if (value === null) {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function toServiceReadingDto(reading: ServiceReading): ServiceReadingDto {
  return {
    id: reading.id,
    propertyCode: reading.propertyCode,
    readingDate: String(reading.readingDate).slice(0, 10),
    electricityReading: toNullableNumber(reading.electricityReading),
    waterReading: toNullableNumber(reading.waterReading),
    electricityConsumption: toNullableNumber(reading.electricityConsumption),
    waterConsumption: toNullableNumber(reading.waterConsumption),
    notes: reading.notes,
    recordedByUserId: reading.recordedByUserId,
    recordedBy: reading.recordedBy
      ? {
          id: reading.recordedBy.id,
          firstName: reading.recordedBy.firstName,
          lastName: reading.recordedBy.lastName,
        }
      : null,
    createdAt: reading.createdAt,
    updatedAt: reading.updatedAt,
  };
}

/** Convierte una lectura registrada en la app en una fila del listado administrativo. */
export function toAppReadingListItem(reading: ServiceReading): ServiceReadingListItemDto {
  return {
    id: `app-${reading.id}`,
    source: 'app',
    readingId: reading.id,
    propertyCode: reading.propertyCode,
    readingDate: String(reading.readingDate).slice(0, 10),
    electricityReading: toNullableNumber(reading.electricityReading),
    waterReading: toNullableNumber(reading.waterReading),
    electricityConsumption: toNullableNumber(reading.electricityConsumption),
    waterConsumption: toNullableNumber(reading.waterConsumption),
    notes: reading.notes,
    recordedByUserId: reading.recordedByUserId,
    recordedBy: reading.recordedBy
      ? {
          id: reading.recordedBy.id,
          firstName: reading.recordedBy.firstName,
          lastName: reading.recordedBy.lastName,
        }
      : null,
    createdAt: reading.createdAt,
    updatedAt: reading.updatedAt,
  };
}

/** Lectura final y consumo de un medidor del historial original (solo lectura). */
export function legacyUtilityValues(utility: OriginalServiceUtilityRecord): {
  reading: number | null;
  consumption: number | null;
} {
  const consumption =
    utility.consumption ??
    (utility.readingEnd !== null && utility.readingStart !== null
      ? round2(utility.readingEnd - utility.readingStart)
      : null);

  if (utility.readingEnd !== null) {
    return { reading: utility.readingEnd, consumption };
  }
  if (utility.readingStart !== null) {
    return {
      reading: round2(utility.readingStart + (utility.consumption ?? 0)),
      consumption,
    };
  }
  return { reading: null, consumption };
}

/** Convierte una fila de la tabla Servicios en una fila del listado administrativo. */
export function toOriginalReadingListItem(
  record: OriginalServiceReadingRecord,
): ServiceReadingListItemDto {
  const electricity = legacyUtilityValues(record.electricity);
  const water = legacyUtilityValues(record.water);
  return {
    id: `original-${record.id}`,
    source: 'original',
    readingId: null,
    propertyCode: record.propertyCode,
    readingDate: toDateKey(record.readingDate),
    electricityReading: electricity.reading,
    waterReading: water.reading,
    electricityConsumption: electricity.consumption,
    waterConsumption: water.consumption,
    notes: record.notes,
    recordedByUserId: null,
    recordedBy: null,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export { toNullableNumber };
