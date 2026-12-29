import { MOCK_OBSERVATIONS } from '../../data/mock/observations';
import type { Observation, ObservationInput } from '../../types/observation';

import {
  API_CONFIG,
  httpRequest,
  mockDelay,
  uploadAndAttach,
  type ApiEnvelope,
  type PaginatedData,
} from './client';
import { readStoredList, writeStoredList } from './storage';

const STORAGE_KEY = 'playa-honda.observations';

function cloneObservation(item: Observation): Observation {
  return { ...item, photos: [...item.photos] };
}

interface BackendObservation {
  id: number;
  propertyCode: string | null;
  category: string;
  description: string;
  location: string | null;
  status: 'REGISTERED' | 'UNDER_REVIEW' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  createdAt: string;
  updatedAt: string;
  attachments: Array<{ fileId: number }>;
}

function mapObservationStatus(status: BackendObservation['status']): Observation['status'] {
  const map: Record<BackendObservation['status'], Observation['status']> = {
    REGISTERED: 'registrada',
    UNDER_REVIEW: 'en_revision',
    IN_PROGRESS: 'en_atencion',
    RESOLVED: 'atendida',
    CLOSED: 'atendida',
  };
  return map[status];
}

function mapObservation(item: BackendObservation): Observation {
  const createdAt = new Date(item.createdAt).toISOString();
  const date = createdAt.slice(0, 10);
  const year = date.slice(0, 4);
  return {
    id: String(item.id),
    code: `OBS-${year}-${String(item.id).padStart(5, '0')}`,
    category: item.category as Observation['category'],
    description: item.description,
    location: item.location ?? '',
    photos: item.attachments.map((attachment) => String(attachment.fileId)),
    date,
    createdAt,
    status: mapObservationStatus(item.status),
    propertyNumber: item.propertyCode ?? '',
  };
}

/** Siguiente código correlativo del año, por ejemplo OBS-2026-006. */
function nextCode(items: Observation[], date: string): string {
  const year = date.slice(0, 4) || String(new Date().getFullYear());
  const maxSequence = items.reduce((max, item) => {
    const match = /^OBS-\d{4}-(\d+)$/.exec(item.code);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `OBS-${year}-${String(maxSequence + 1).padStart(3, '0')}`;
}

/**
 * Servicio de observaciones del condominio.
 * La base de datos actual no tiene una tabla de observaciones, por eso este módulo
 * trabaja siempre con datos de demostración guardados en este dispositivo.
 */
export const observationsService = {
  async getObservations(): Promise<Observation[]> {
    if (API_CONFIG.mode === 'http') {
      const response = await httpRequest<ApiEnvelope<PaginatedData<BackendObservation>>>(
        '/observations?limit=100',
      );
      return response.data.items.map(mapObservation);
    }
    await mockDelay(450);
    return (readStoredList<Observation>(STORAGE_KEY) ?? MOCK_OBSERVATIONS).map((item) => cloneObservation(item));
  },

  async createObservation(input: ObservationInput): Promise<Observation> {
    if (API_CONFIG.mode === 'http') {
      const response = await httpRequest<ApiEnvelope<BackendObservation>>('/observations', {
        method: 'POST',
        body: {
          category: input.category,
          description: input.description,
          location: input.location || undefined,
          ...(input.propertyNumber ? { propertyCode: input.propertyNumber } : {}),
        },
      });
      await Promise.all(
        input.photos.map((photo) =>
          uploadAndAttach(photo, 'observations', response.data.id),
        ),
      );
      return mapObservation(response.data);
    }
    await mockDelay(600);
    const stored = readStoredList<Observation>(STORAGE_KEY) ?? MOCK_OBSERVATIONS;
    const observation: Observation = {
      ...input,
      photos: [...input.photos],
      id: `obs-${Date.now().toString(36)}`,
      code: nextCode(stored, input.date),
      status: 'registrada',
      createdAt: new Date().toISOString(),
    };
    writeStoredList(STORAGE_KEY, [observation, ...stored]);
    return cloneObservation(observation);
  },
};
