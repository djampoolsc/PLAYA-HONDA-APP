import { MOCK_INCIDENTS } from '../../data/mock/incidents';
import type { Incident, IncidentInput } from '../../types/incident';

import { mockDelay } from './client';
import { readStoredList, writeStoredList } from './storage';

const STORAGE_KEY = 'playa-honda.incidents';

function cloneIncident(item: Incident): Incident {
  return { ...item, photos: [...item.photos] };
}

/** Siguiente código correlativo del año, por ejemplo INC-2026-042. */
function nextCode(items: Incident[], date: string): string {
  const year = date.slice(0, 4) || String(new Date().getFullYear());
  const maxSequence = items.reduce((max, item) => {
    const match = /^INC-\d{4}-(\d+)$/.exec(item.code);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `INC-${year}-${String(maxSequence + 1).padStart(3, '0')}`;
}

/**
 * Servicio de incidencias del condominio.
 * La base de datos actual no tiene una tabla de incidencias, por eso este módulo
 * trabaja siempre con datos de demostración guardados en este dispositivo.
 */
export const incidentsService = {
  async getIncidents(): Promise<Incident[]> {
    await mockDelay(450);
    return (readStoredList<Incident>(STORAGE_KEY) ?? MOCK_INCIDENTS).map((item) => cloneIncident(item));
  },

  async createIncident(input: IncidentInput): Promise<Incident> {
    await mockDelay(600);
    const stored = readStoredList<Incident>(STORAGE_KEY) ?? MOCK_INCIDENTS;
    const incident: Incident = {
      ...input,
      photos: [...input.photos],
      id: `inc-${Date.now().toString(36)}`,
      code: nextCode(stored, input.date),
      status: 'registrada',
      createdAt: new Date().toISOString(),
    };
    writeStoredList(STORAGE_KEY, [incident, ...stored]);
    return cloneIncident(incident);
  },
};
