import { MOCK_INCIDENTS } from '../../data/mock/incidents';
import type { Incident, IncidentInput } from '../../types/incident';

import {
  API_CONFIG,
  httpRequest,
  mockDelay,
  uploadAndAttach,
  type ApiEnvelope,
  type PaginatedData,
} from './client';
import { readStoredList, writeStoredList } from './storage';

const STORAGE_KEY = 'playa-honda.incidents';

function cloneIncident(item: Incident): Incident {
  return { ...item, photos: [...item.photos] };
}

interface BackendIncident {
  id: number;
  propertyCode: string | null;
  type: string;
  title: string;
  description: string;
  location: string | null;
  occurredAt: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'REGISTERED' | 'PENDING' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  attachments: Array<{ fileId: number }>;
}

function mapPriority(priority: BackendIncident['priority']): Incident['priority'] {
  const map: Record<BackendIncident['priority'], Incident['priority']> = {
    LOW: 'baja',
    MEDIUM: 'media',
    HIGH: 'alta',
    URGENT: 'urgente',
  };
  return map[priority];
}

function mapStatus(status: BackendIncident['status']): Incident['status'] {
  const map: Record<BackendIncident['status'], Incident['status']> = {
    REGISTERED: 'registrada',
    PENDING: 'pendiente',
    IN_PROGRESS: 'en_atencion',
    RESOLVED: 'resuelta',
    CLOSED: 'resuelta',
  };
  return map[status];
}

function mapIncident(item: BackendIncident): Incident {
  const createdAt = new Date(item.createdAt).toISOString();
  const occurredAt = new Date(item.occurredAt).toISOString();
  const date = occurredAt.slice(0, 10);
  const year = date.slice(0, 4);
  return {
    id: String(item.id),
    code: `INC-${year}-${String(item.id).padStart(5, '0')}`,
    type: item.type as Incident['type'],
    title: item.title,
    description: item.description,
    location: item.location ?? '',
    priority: mapPriority(item.priority),
    photos: item.attachments.map((attachment) => String(attachment.fileId)),
    date,
    status: mapStatus(item.status),
    propertyNumber: item.propertyCode ?? '',
    createdAt,
  };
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
    if (API_CONFIG.mode === 'http') {
      const response = await httpRequest<ApiEnvelope<PaginatedData<BackendIncident>>>(
        '/incidents?limit=100',
      );
      return response.data.items.map(mapIncident);
    }
    await mockDelay(450);
    return (readStoredList<Incident>(STORAGE_KEY) ?? MOCK_INCIDENTS).map((item) => cloneIncident(item));
  },

  async createIncident(input: IncidentInput): Promise<Incident> {
    if (API_CONFIG.mode === 'http') {
      const occurredAt = new Date(`${input.date}T12:00:00`).toISOString();
      const priorities: Record<Incident['priority'], BackendIncident['priority']> = {
        baja: 'LOW',
        media: 'MEDIUM',
        alta: 'HIGH',
        urgente: 'URGENT',
      };
      const response = await httpRequest<ApiEnvelope<BackendIncident>>('/incidents', {
        method: 'POST',
        body: {
          type: input.type,
          title: input.title,
          description: input.description,
          location: input.location || null,
          occurredAt,
          priority: priorities[input.priority],
          ...(input.propertyNumber ? { propertyCode: input.propertyNumber } : {}),
        },
      });
      await Promise.all(
        input.photos.map((photo) =>
          uploadAndAttach(photo, 'incidents', response.data.id),
        ),
      );
      return mapIncident(response.data);
    }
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
