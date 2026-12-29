import { MOCK_UTILITY_READINGS } from '../../data/mock/utilities';
import type {
  PropertyReadingContext,
  RecordServiceReadingPayload,
  ServiceReadingRecord,
} from '../../types/serviceReading';
import type { ReadingStatus, UtilityReading, UtilityType } from '../../types/utility';

import { API_CONFIG, ApiError, httpRequest, mockDelay } from './client';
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

/** Quita el prefijo opcional del QR de propiedad. */
export function normalizePropertyQr(value: string): string {
  const trimmed = value.trim();
  if (trimmed.toUpperCase().startsWith('PH-PROP:')) {
    return trimmed.slice('PH-PROP:'.length).trim();
  }
  return trimmed;
}

interface MockRecord extends ServiceReadingRecord {
  propertyCode: string;
}

const mockRecorded: MockRecord[] = [];

function buildMockContext(code: string): PropertyReadingContext {
  if (code !== '145' && code !== 'PH-145') {
    throw new ApiError('Propiedad no encontrada. Verifica el código del QR.', 404);
  }
  const last = mockRecorded
    .filter((item) => item.propertyCode === code)
    .sort((a, b) => b.readingDate.localeCompare(a.readingDate))[0];
  return {
    property: {
      codigo: '145',
      manzana: 'C8',
      lote: '2',
      departamento: 0,
      propietarioNombre: 'Residente Demo',
    },
    previous: {
      electricityReading: last?.electricityReading ?? 1240.5,
      waterReading: last?.waterReading ?? 326.2,
    },
    todayReading: last?.readingDate === new Date().toISOString().slice(0, 10) ? last : null,
  };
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

  /** Consulta la propiedad y sus últimas lecturas para abrir el formulario tras escanear el QR. */
  async getPropertyForReading(rawCode: string): Promise<PropertyReadingContext> {
    const code = normalizePropertyQr(rawCode);
    if (API_CONFIG.mode === 'http') {
      const response = await httpRequest<ApiEnvelope<PropertyReadingContext>>(
        `/services/readings/property/${encodeURIComponent(code)}`,
      );
      return response.data;
    }
    await mockDelay(350);
    return buildMockContext(code);
  },

  /** Registra las lecturas de luz y agua de una propiedad. */
  async recordReading(payload: RecordServiceReadingPayload): Promise<ServiceReadingRecord> {
    if (API_CONFIG.mode === 'http') {
      const response = await httpRequest<ApiEnvelope<ServiceReadingRecord>>('/services/readings', {
        method: 'POST',
        body: payload,
      });
      return response.data;
    }
    await mockDelay(500);
    const code = normalizePropertyQr(payload.propertyCode);
    const readingDate = payload.readingDate ?? new Date().toISOString().slice(0, 10);
    if (mockRecorded.some((item) => item.propertyCode === code && item.readingDate === readingDate)) {
      throw new ApiError('Ya existe una lectura registrada para esta propiedad en esa fecha.', 409);
    }
    const context = buildMockContext(code);
    const record: MockRecord = {
      id: mockRecorded.length + 1,
      propertyCode: code,
      readingDate,
      electricityReading: payload.electricityReading ?? null,
      waterReading: payload.waterReading ?? null,
      electricityConsumption:
        payload.electricityReading !== undefined && context.previous.electricityReading !== null
          ? Math.round((payload.electricityReading - context.previous.electricityReading) * 100) / 100
          : null,
      waterConsumption:
        payload.waterReading !== undefined && context.previous.waterReading !== null
          ? Math.round((payload.waterReading - context.previous.waterReading) * 100) / 100
          : null,
      notes: payload.notes ?? null,
      recordedByUserId: 0,
      recordedBy: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockRecorded.push(record);
    return record;
  },
};
