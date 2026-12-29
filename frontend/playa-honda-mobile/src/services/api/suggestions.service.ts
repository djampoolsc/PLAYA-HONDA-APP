import { MOCK_SUGGESTIONS } from '../../data/mock/suggestions';
import type { Suggestion, SuggestionInput } from '../../types/suggestion';

import {
  API_CONFIG,
  httpRequest,
  mockDelay,
  uploadAndAttach,
  type ApiEnvelope,
  type PaginatedData,
} from './client';
import { readStoredList, writeStoredList } from './storage';

const STORAGE_KEY = 'playa-honda.suggestions';

function cloneSuggestion(item: Suggestion): Suggestion {
  return { ...item };
}

interface BackendSuggestion {
  id: number;
  propertyCode: string | null;
  category: string;
  subject: string;
  description: string;
  status: 'REGISTERED' | 'UNDER_REVIEW' | 'RESPONDED' | 'CLOSED';
  adminResponse: string | null;
  createdAt: string;
  updatedAt: string;
  attachments: Array<{ fileId: number }>;
}

function mapSuggestionStatus(status: BackendSuggestion['status']): Suggestion['status'] {
  const map: Record<BackendSuggestion['status'], Suggestion['status']> = {
    REGISTERED: 'enviada',
    UNDER_REVIEW: 'en_evaluacion',
    RESPONDED: 'aprobada',
    CLOSED: 'implementada',
  };
  return map[status];
}

function mapSuggestion(item: BackendSuggestion): Suggestion {
  const createdAt = new Date(item.createdAt).toISOString();
  const date = createdAt.slice(0, 10);
  const year = date.slice(0, 4);
  return {
    id: String(item.id),
    code: `SUG-${year}-${String(item.id).padStart(5, '0')}`,
    category: item.category as Suggestion['category'],
    subject: item.subject,
    description: item.description,
    image: item.attachments[0] ? String(item.attachments[0].fileId) : undefined,
    date,
    createdAt,
    status: mapSuggestionStatus(item.status),
    ...(item.adminResponse ? { response: item.adminResponse } : {}),
    propertyNumber: item.propertyCode ?? '',
  };
}

/** Siguiente código correlativo del año, por ejemplo SUG-2026-006. */
function nextCode(items: Suggestion[], date: string): string {
  const year = date.slice(0, 4) || String(new Date().getFullYear());
  const maxSequence = items.reduce((max, item) => {
    const match = /^SUG-\d{4}-(\d+)$/.exec(item.code);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `SUG-${year}-${String(maxSequence + 1).padStart(3, '0')}`;
}

/**
 * Servicio de recomendaciones del propietario.
 * La base de datos actual no tiene una tabla de recomendaciones, por eso este módulo
 * trabaja siempre con datos de demostración guardados en este dispositivo.
 */
export const suggestionsService = {
  async getSuggestions(): Promise<Suggestion[]> {
    if (API_CONFIG.mode === 'http') {
      const response = await httpRequest<ApiEnvelope<PaginatedData<BackendSuggestion>>>(
        '/suggestions?limit=100',
      );
      return response.data.items.map(mapSuggestion);
    }
    await mockDelay(450);
    return (readStoredList<Suggestion>(STORAGE_KEY) ?? MOCK_SUGGESTIONS).map((item) => cloneSuggestion(item));
  },

  async createSuggestion(input: SuggestionInput): Promise<Suggestion> {
    if (API_CONFIG.mode === 'http') {
      const response = await httpRequest<ApiEnvelope<BackendSuggestion>>('/suggestions', {
        method: 'POST',
        body: {
          category: input.category,
          subject: input.subject,
          description: input.description,
          ...(input.propertyNumber ? { propertyCode: input.propertyNumber } : {}),
        },
      });
      if (input.image) {
        await uploadAndAttach(input.image, 'suggestions', response.data.id);
      }
      return mapSuggestion(response.data);
    }
    await mockDelay(600);
    const stored = readStoredList<Suggestion>(STORAGE_KEY) ?? MOCK_SUGGESTIONS;
    const suggestion: Suggestion = {
      ...input,
      id: `sug-${Date.now().toString(36)}`,
      code: nextCode(stored, input.date),
      status: 'enviada',
      createdAt: new Date().toISOString(),
    };
    writeStoredList(STORAGE_KEY, [suggestion, ...stored]);
    return cloneSuggestion(suggestion);
  },
};
