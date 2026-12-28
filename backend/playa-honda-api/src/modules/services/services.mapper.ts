import { formatPeriodLabel, toDateKey } from '../../common/utils/date-period.js';
import type { OriginalServiceReadingRecord } from '../../integrations/original-database/original-database.types.js';

export type UtilityType = 'water' | 'electricity';
export type ReadingStatusDto = 'validada' | 'pendiente';

export interface UtilityReadingDto {
  id: string;
  utility: UtilityType;
  propertyCode: string;
  period: string;
  monthKey: string;
  readingDate: string;
  previousReading: number;
  currentReading: number;
  consumption: number;
  amount: number | null;
  costPerUnit: number | null;
  internetAmount: number | null;
  paidAmount: number | null;
  paidAt: string | null;
  status: ReadingStatusDto;
  note?: string;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Convierte una fila de Servicios en una lectura de agua o electricidad.
 * Usa las lecturas y el consumo de la base original; no modifica los valores.
 */
export function toUtilityReadingDto(
  record: OriginalServiceReadingRecord,
  utility: UtilityType,
): UtilityReadingDto {
  const reading = record[utility];
  const previousReading = reading.readingStart ?? 0;
  const currentReading =
    reading.readingEnd ?? round2(previousReading + (reading.consumption ?? 0));
  const consumption =
    reading.consumption ?? round2(currentReading - previousReading);
  const readingDate = toDateKey(record.readingDate);
  const paid = record.paidAt !== null || (record.paidAmount ?? 0) > 0;

  return {
    id: `${utility}-${record.id}`,
    utility,
    propertyCode: record.propertyCode,
    period: formatPeriodLabel(readingDate),
    monthKey: readingDate.slice(0, 7),
    readingDate,
    previousReading,
    currentReading,
    consumption,
    amount: reading.amount,
    costPerUnit: reading.costPerUnit,
    internetAmount: record.internetAmount,
    paidAmount: record.paidAmount,
    paidAt: record.paidAt ? toDateKey(record.paidAt) : null,
    status: paid ? 'validada' : 'pendiente',
    ...(record.notes ? { note: record.notes } : {}),
  };
}
