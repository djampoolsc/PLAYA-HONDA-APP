import { MOCK_UTILITY_READINGS } from '../../data/mock/utilities';
import type { ReadingStatus, UtilityReading, UtilityType } from '../../types/utility';

import { API_CONFIG, httpRequest, mockDelay } from './client';
import type { ApiEnvelope, PaginatedData } from './client';

interface BackendReading {
  id: string;
  utility: UtilityType;
  period: string;
  monthKey: string;
  readingDate: string;
  previousReading: number;
  currentReading: number;
  status: string;
  note?: string | null;
}

function mapReading(item: BackendReading): UtilityReading {
  const status: ReadingStatus = item.status === 'validada' ? 'validada' : 'pendiente';
  return {
    id: item.id,
    utility: item.utility,
    period: item.period,
    monthKey: item.monthKey,
    readingDate: item.readingDate,
    previousReading: item.previousReading,
    currentReading: item.currentReading,
    status,
    ...(item.note ? { note: item.note } : {}),
  };
}

async function fetchUtility(utility: UtilityType): Promise<UtilityReading[]> {
  const response = await httpRequest<ApiEnvelope<PaginatedData<BackendReading>>>(`/services/${utility}?limit=100`);
  return response.data.items.map(mapReading);
}

/**
 * Servicio de lecturas de agua y electricidad.
 * En modo 'mock' devuelve los datos de demostración.
 * En modo 'http' llama a NestJS: GET /services/water y GET /services/electricity.
 */
export const servicesService = {
  async getReadings(): Promise<UtilityReading[]> {
    if (API_CONFIG.mode === 'http') {
      const [water, electricity] = await Promise.all([fetchUtility('water'), fetchUtility('electricity')]);
      return [...water, ...electricity];
    }
    await mockDelay(450);
    return MOCK_UTILITY_READINGS.map((reading) => ({ ...reading }));
  },
};
