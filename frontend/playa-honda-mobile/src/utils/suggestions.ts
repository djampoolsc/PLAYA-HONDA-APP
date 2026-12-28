import {
  bulbOutline,
  calendarOutline,
  constructOutline,
  flashOutline,
  leafOutline,
  shieldCheckmarkOutline,
  trashOutline,
} from 'ionicons/icons';

import type { SuggestionCategory, SuggestionStatus } from '../types/suggestion';

import type { CaseTone } from './complaints';

export const SUGGESTION_STATUS_META: Record<SuggestionStatus, { label: string; tone: CaseTone }> = {
  enviada: { label: 'Enviada', tone: 'info' },
  en_evaluacion: { label: 'En evaluación', tone: 'warning' },
  aprobada: { label: 'Aprobada', tone: 'teal' },
  implementada: { label: 'Implementada', tone: 'success' },
};

/** Orden de los estados en los filtros. */
export const SUGGESTION_STATUS_ORDER: SuggestionStatus[] = ['enviada', 'en_evaluacion', 'aprobada', 'implementada'];

export const SUGGESTION_CATEGORY_META: Record<SuggestionCategory, { label: string; icon: string }> = {
  areas_comunes: { label: 'Áreas comunes', icon: leafOutline },
  seguridad: { label: 'Seguridad', icon: shieldCheckmarkOutline },
  limpieza: { label: 'Limpieza', icon: trashOutline },
  mantenimiento: { label: 'Mantenimiento', icon: constructOutline },
  eventos: { label: 'Eventos', icon: calendarOutline },
  servicios: { label: 'Servicios', icon: flashOutline },
  otros: { label: 'Otros', icon: bulbOutline },
};

export const SUGGESTION_CATEGORY_ORDER: SuggestionCategory[] = [
  'areas_comunes',
  'seguridad',
  'limpieza',
  'mantenimiento',
  'eventos',
  'servicios',
  'otros',
];
