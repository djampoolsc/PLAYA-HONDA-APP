import {
  businessOutline,
  chatboxEllipsesOutline,
  constructOutline,
  flashOutline,
  peopleOutline,
  shieldCheckmarkOutline,
  trashOutline,
  waterOutline,
} from 'ionicons/icons';

import type { ComplaintCategory, ComplaintStatus } from '../types/complaint';

export type CaseTone = 'info' | 'warning' | 'teal' | 'success' | 'default';

export const COMPLAINT_STATUS_META: Record<ComplaintStatus, { label: string; tone: CaseTone }> = {
  registrado: { label: 'Registrado', tone: 'info' },
  en_revision: { label: 'En revisión', tone: 'warning' },
  en_proceso: { label: 'En proceso', tone: 'teal' },
  atendido: { label: 'Atendido', tone: 'success' },
  cerrado: { label: 'Cerrado', tone: 'default' },
};

/** Orden de los estados en los filtros y en la línea de tiempo. */
export const COMPLAINT_STATUS_ORDER: ComplaintStatus[] = [
  'registrado',
  'en_revision',
  'en_proceso',
  'atendido',
  'cerrado',
];

export const COMPLAINT_CATEGORY_META: Record<ComplaintCategory, { label: string; icon: string }> = {
  agua: { label: 'Agua y desagüe', icon: waterOutline },
  electricidad: { label: 'Electricidad', icon: flashOutline },
  mantenimiento: { label: 'Mantenimiento', icon: constructOutline },
  seguridad: { label: 'Seguridad', icon: shieldCheckmarkOutline },
  limpieza: { label: 'Limpieza', icon: trashOutline },
  areas_comunes: { label: 'Áreas comunes', icon: peopleOutline },
  administracion: { label: 'Administración', icon: businessOutline },
  otros: { label: 'Otros', icon: chatboxEllipsesOutline },
};

export const COMPLAINT_CATEGORY_ORDER: ComplaintCategory[] = [
  'agua',
  'electricidad',
  'mantenimiento',
  'seguridad',
  'limpieza',
  'areas_comunes',
  'administracion',
  'otros',
];
