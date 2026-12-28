import { MOCK_COMPLAINTS } from '../../data/mock/complaints';
import type { Complaint, ComplaintInput } from '../../types/complaint';

import { mockDelay } from './client';
import { readStoredList, writeStoredList } from './storage';

const STORAGE_KEY = 'playa-honda.complaints';

function cloneComplaint(item: Complaint): Complaint {
  return { ...item, photos: [...item.photos] };
}

/** Siguiente código correlativo del año, por ejemplo REC-2026-007. */
function nextCode(items: Complaint[], date: string): string {
  const year = date.slice(0, 4) || String(new Date().getFullYear());
  const maxSequence = items.reduce((max, item) => {
    const match = /^REC-\d{4}-(\d+)$/.exec(item.code);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `REC-${year}-${String(maxSequence + 1).padStart(3, '0')}`;
}

/**
 * Servicio de reclamos del propietario.
 * La base de datos actual no tiene una tabla de reclamos, por eso este módulo
 * trabaja siempre con datos de demostración guardados en este dispositivo.
 */
export const complaintsService = {
  async getComplaints(): Promise<Complaint[]> {
    await mockDelay(450);
    return (readStoredList<Complaint>(STORAGE_KEY) ?? MOCK_COMPLAINTS).map((item) => cloneComplaint(item));
  },

  async createComplaint(input: ComplaintInput): Promise<Complaint> {
    await mockDelay(600);
    const stored = readStoredList<Complaint>(STORAGE_KEY) ?? MOCK_COMPLAINTS;
    const complaint: Complaint = {
      ...input,
      photos: [...input.photos],
      id: `rec-${Date.now().toString(36)}`,
      code: nextCode(stored, input.date),
      status: 'registrado',
      createdAt: new Date().toISOString(),
    };
    writeStoredList(STORAGE_KEY, [complaint, ...stored]);
    return cloneComplaint(complaint);
  },
};
