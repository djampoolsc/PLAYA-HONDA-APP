import { MOCK_COMPLAINTS } from '../../data/mock/complaints';
import type { Complaint, ComplaintInput } from '../../types/complaint';

import {
  API_CONFIG,
  httpRequest,
  mockDelay,
  uploadAndAttach,
  type ApiEnvelope,
  type PaginatedData,
} from './client';
import { readStoredList, writeStoredList } from './storage';

const STORAGE_KEY = 'playa-honda.complaints';

function cloneComplaint(item: Complaint): Complaint {
  return { ...item, photos: [...item.photos] };
}

interface BackendComplaint {
  id: number;
  propertyCode: string | null;
  category: string;
  subject: string;
  description: string;
  status: 'REGISTERED' | 'UNDER_REVIEW' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  adminResponse: string | null;
  createdAt: string;
  updatedAt: string;
  attachments: Array<{ fileId: number }>;
}

function mapStatus(status: BackendComplaint['status']): Complaint['status'] {
  const map: Record<BackendComplaint['status'], Complaint['status']> = {
    REGISTERED: 'registrado',
    UNDER_REVIEW: 'en_revision',
    IN_PROGRESS: 'en_proceso',
    RESOLVED: 'atendido',
    CLOSED: 'cerrado',
  };
  return map[status];
}

function mapComplaint(item: BackendComplaint): Complaint {
  const createdAt = new Date(item.createdAt).toISOString();
  const date = createdAt.slice(0, 10);
  const year = date.slice(0, 4);
  return {
    id: String(item.id),
    code: `REC-${year}-${String(item.id).padStart(5, '0')}`,
    category: item.category as Complaint['category'],
    subject: item.subject,
    description: item.description,
    location: item.propertyCode ? `Propiedad ${item.propertyCode}` : 'Condominio',
    photos: item.attachments.map((attachment) => String(attachment.fileId)),
    date,
    createdAt,
    status: mapStatus(item.status),
    ...(item.adminResponse ? { response: item.adminResponse } : {}),
    propertyNumber: item.propertyCode ?? '',
  };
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
    if (API_CONFIG.mode === 'http') {
      const response = await httpRequest<ApiEnvelope<PaginatedData<BackendComplaint>>>(
        '/complaints?limit=100',
      );
      return response.data.items.map(mapComplaint);
    }
    await mockDelay(450);
    return (readStoredList<Complaint>(STORAGE_KEY) ?? MOCK_COMPLAINTS).map((item) => cloneComplaint(item));
  },

  async createComplaint(input: ComplaintInput): Promise<Complaint> {
    if (API_CONFIG.mode === 'http') {
      const response = await httpRequest<ApiEnvelope<BackendComplaint>>('/complaints', {
        method: 'POST',
        body: {
          category: input.category,
          subject: input.subject,
          description: input.description,
          ...(input.propertyNumber ? { propertyCode: input.propertyNumber } : {}),
        },
      });
      await Promise.all(
        input.photos.map((photo) =>
          uploadAndAttach(photo, 'complaints', response.data.id),
        ),
      );
      return mapComplaint(response.data);
    }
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
