import { MOCK_VISITORS } from '../../data/mock/visitors';
import type { Visitor, VisitorInput, VisitorStatus } from '../../types/visitor';

import { API_CONFIG, httpRequest, mockDelay } from './client';
import type { ApiEnvelope, PaginatedData } from './client';

const STORAGE_KEY = 'playa-honda.visitors';

interface BackendVisitor {
  id: number;
  propertyCode: string | null;
  fullName: string;
  documentType: string | null;
  documentNumber: string | null;
  visitDate: string;
  estimatedEntryAt: string | null;
  estimatedExitAt: string | null;
  guestsCount: number;
  observations: string | null;
  authorizationCode: string;
  status: string;
  createdAt: string;
}

const STATUS_MAP: Record<string, VisitorStatus> = {
  PENDING: 'pendiente',
  AUTHORIZED: 'autorizado',
  REJECTED: 'rechazado',
  CHECKED_IN: 'autorizado',
  CHECKED_OUT: 'finalizado',
  CANCELLED: 'rechazado',
};

function formatTime(value: string | null): string {
  if (!value) {
    return '';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

function mapVisitor(item: BackendVisitor): Visitor {
  return {
    id: String(item.id),
    fullName: item.fullName,
    document: item.documentNumber ?? '',
    visitDate: item.visitDate.slice(0, 10),
    entryTime: formatTime(item.estimatedEntryAt),
    exitTime: formatTime(item.estimatedExitAt),
    guests: item.guestsCount,
    ...(item.observations ? { notes: item.observations } : {}),
    status: STATUS_MAP[item.status] ?? 'pendiente',
    qrCode: item.authorizationCode,
    propertyNumber: item.propertyCode ?? '',
    createdAt: item.createdAt,
  };
}

function readStoredVisitors(): Visitor[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Visitor[]) : null;
  } catch {
    return null;
  }
}

function writeStoredVisitors(visitors: Visitor[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(visitors));
  } catch {
    // Sin almacenamiento disponible: el registro queda solo en memoria.
  }
}

/** Código de demostración con formato PH-VIS-XXXXXX. */
function generateQrCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let index = 0; index < 6; index += 1) {
    code += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
  }
  return `PH-VIS-${code}`;
}

/**
 * Servicio de registro de invitados.
 * En modo 'mock' usa los datos de demostración y guarda los registros nuevos
 * en este dispositivo (localStorage).
 * En modo 'http' llama a NestJS: GET /visitors y POST /visitors.
 */
export const visitorsService = {
  async getVisitors(): Promise<Visitor[]> {
    if (API_CONFIG.mode === 'http') {
      const response = await httpRequest<ApiEnvelope<PaginatedData<BackendVisitor>>>('/visitors?limit=100');
      return response.data.items.map(mapVisitor);
    }
    await mockDelay(450);
    return (readStoredVisitors() ?? MOCK_VISITORS).map((visitor) => ({ ...visitor }));
  },

  async createVisitor(input: VisitorInput): Promise<Visitor> {
    if (API_CONFIG.mode === 'http') {
      const response = await httpRequest<ApiEnvelope<BackendVisitor>>('/visitors', {
        method: 'POST',
        body: {
          fullName: input.fullName,
          documentType: input.documentType ?? (/^\d{8}$/.test(input.document) ? 'DNI' : 'CE'),
          documentNumber: input.document,
          visitDate: input.visitDate,
          guestsCount: input.guests,
          ...(input.notes ? { observations: input.notes } : {}),
          ...(input.propertyNumber ? { propertyCode: input.propertyNumber } : {}),
        },
      });
      return mapVisitor(response.data);
    }
    await mockDelay(600);
    const visitor: Visitor = {
      ...input,
      id: `v-${Date.now().toString(36)}`,
      status: 'pendiente',
      qrCode: generateQrCode(),
      createdAt: new Date().toISOString(),
    };
    const stored = readStoredVisitors() ?? MOCK_VISITORS;
    writeStoredVisitors([visitor, ...stored]);
    return { ...visitor };
  },
};
