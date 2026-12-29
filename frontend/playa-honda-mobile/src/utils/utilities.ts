import { flashOutline, waterOutline } from 'ionicons/icons';

import type { ReadingStatus, UtilityReading, UtilityType } from '../types/utility';

import { round2 } from './format';

export const UTILITY_META: Record<UtilityType, { label: string; unit: string; icon: string }> = {
  water: { label: 'Agua', unit: 'm³', icon: waterOutline },
  electricity: { label: 'Electricidad', unit: 'kWh', icon: flashOutline },
};

export type ReadingStatusTone = 'success' | 'warning' | 'info';

export const READING_STATUS_META: Record<ReadingStatus, { label: string; tone: ReadingStatusTone }> = {
  validada: { label: 'Validada', tone: 'success' },
  observada: { label: 'Observada', tone: 'warning' },
  pendiente: { label: 'Pendiente', tone: 'info' },
};

/** Consumo de una lectura: diferencia entre lectura actual y anterior. */
export function getConsumption(reading: UtilityReading): number {
  return round2(reading.currentReading - reading.previousReading);
}

export interface UtilityIndicators {
  latest: UtilityReading;
  latestConsumption: number;
  average: number;
  variation: number | null;
  previous: UtilityReading | null;
}

/**
 * Calcula los indicadores a partir de las lecturas ordenadas de más reciente a más antigua.
 */
export function computeIndicators(descendingReadings: UtilityReading[]): UtilityIndicators | null {
  if (descendingReadings.length === 0) {
    return null;
  }

  const latest = descendingReadings[0];
  const previous = descendingReadings[1] ?? null;
  const consumptions = descendingReadings.map(getConsumption);
  const average = round2(consumptions.reduce((sum, value) => sum + value, 0) / consumptions.length);
  const latestConsumption = getConsumption(latest);

  let variation: number | null = null;
  if (previous) {
    const previousConsumption = getConsumption(previous);
    if (previousConsumption > 0) {
      variation = ((latestConsumption - previousConsumption) / previousConsumption) * 100;
    }
  }

  return { latest, latestConsumption, average, variation, previous };
}
