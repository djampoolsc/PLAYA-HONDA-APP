import { MOCK_SUGGESTIONS } from '../../data/mock/suggestions';
import type { Suggestion, SuggestionInput } from '../../types/suggestion';

import { mockDelay } from './client';
import { readStoredList, writeStoredList } from './storage';

const STORAGE_KEY = 'playa-honda.suggestions';

function cloneSuggestion(item: Suggestion): Suggestion {
  return { ...item };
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
    await mockDelay(450);
    return (readStoredList<Suggestion>(STORAGE_KEY) ?? MOCK_SUGGESTIONS).map((item) => cloneSuggestion(item));
  },

  async createSuggestion(input: SuggestionInput): Promise<Suggestion> {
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
