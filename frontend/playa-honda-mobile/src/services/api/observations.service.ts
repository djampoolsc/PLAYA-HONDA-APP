import { MOCK_OBSERVATIONS } from '../../data/mock/observations';
import type { Observation, ObservationInput } from '../../types/observation';

import { mockDelay } from './client';
import { readStoredList, writeStoredList } from './storage';

const STORAGE_KEY = 'playa-honda.observations';

function cloneObservation(item: Observation): Observation {
  return { ...item, photos: [...item.photos] };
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
    await mockDelay(450);
    return (readStoredList<Observation>(STORAGE_KEY) ?? MOCK_OBSERVATIONS).map((item) => cloneObservation(item));
  },

  async createObservation(input: ObservationInput): Promise<Observation> {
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
