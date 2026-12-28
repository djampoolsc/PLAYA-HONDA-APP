import {
  constructOutline,
  eyeOutline,
  homeOutline,
  peopleOutline,
  shieldCheckmarkOutline,
  trashOutline,
} from 'ionicons/icons';

import type { ObservationCategory, ObservationStatus } from '../types/observation';

import type { CaseTone } from './complaints';

export const OBSERVATION_STATUS_META: Record<ObservationStatus, { label: string; tone: CaseTone }> = {
  registrada: { label: 'Registrada', tone: 'info' },
  en_revision: { label: 'En revisión', tone: 'warning' },
  en_atencion: { label: 'En atención', tone: 'teal' },
  atendida: { label: 'Atendida', tone: 'success' },
};

/** Orden de los estados en los filtros. */
export const OBSERVATION_STATUS_ORDER: ObservationStatus[] = ['registrada', 'en_revision', 'en_atencion', 'atendida'];

export const OBSERVATION_CATEGORY_META: Record<ObservationCategory, { label: string; icon: string }> = {
  areas_comunes: { label: 'Áreas comunes', icon: peopleOutline },
  limpieza: { label: 'Limpieza', icon: trashOutline },
  mantenimiento: { label: 'Mantenimiento', icon: constructOutline },
  seguridad: { label: 'Seguridad', icon: shieldCheckmarkOutline },
  convivencia: { label: 'Convivencia', icon: homeOutline },
  otros: { label: 'Otros', icon: eyeOutline },
};

export const OBSERVATION_CATEGORY_ORDER: ObservationCategory[] = [
  'areas_comunes',
  'limpieza',
  'mantenimiento',
  'seguridad',
  'convivencia',
  'otros',
];
