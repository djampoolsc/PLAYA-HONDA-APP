import {
  alertCircleOutline,
  arrowDownCircleOutline,
  arrowUpCircleOutline,
  bulbOutline,
  ellipsisHorizontalCircleOutline,
  keyOutline,
  peopleOutline,
  removeCircleOutline,
  shieldCheckmarkOutline,
  trashOutline,
  waterOutline,
} from 'ionicons/icons';

import type { IncidentPriority, IncidentStatus, IncidentType } from '../types/incident';

import type { CaseTone } from './complaints';

export type PriorityTone = 'danger' | 'warning' | 'info' | 'default';

export const INCIDENT_STATUS_META: Record<IncidentStatus, { label: string; tone: CaseTone }> = {
  registrada: { label: 'Registrada', tone: 'info' },
  pendiente: { label: 'Pendiente', tone: 'warning' },
  en_atencion: { label: 'En atención', tone: 'teal' },
  resuelta: { label: 'Resuelta', tone: 'success' },
};

/** Orden de los estados en los filtros. */
export const INCIDENT_STATUS_ORDER: IncidentStatus[] = ['registrada', 'pendiente', 'en_atencion', 'resuelta'];

export const INCIDENT_PRIORITY_META: Record<
  IncidentPriority,
  { label: string; tone: PriorityTone; icon: string; description: string }
> = {
  urgente: {
    label: 'Urgente',
    tone: 'danger',
    icon: alertCircleOutline,
    description: 'Riesgo o daño que requiere atención inmediata.',
  },
  alta: {
    label: 'Alta',
    tone: 'warning',
    icon: arrowUpCircleOutline,
    description: 'Debe atenderse lo antes posible.',
  },
  media: {
    label: 'Media',
    tone: 'info',
    icon: removeCircleOutline,
    description: 'Atención habitual del equipo.',
  },
  baja: {
    label: 'Baja',
    tone: 'default',
    icon: arrowDownCircleOutline,
    description: 'Puede esperar sin afectar la convivencia.',
  },
};

/** Orden de las prioridades, de mayor a menor urgencia. */
export const INCIDENT_PRIORITY_ORDER: IncidentPriority[] = ['urgente', 'alta', 'media', 'baja'];

export const INCIDENT_TYPE_META: Record<IncidentType, { label: string; icon: string }> = {
  agua: { label: 'Agua y desagüe', icon: waterOutline },
  alumbrado: { label: 'Alumbrado', icon: bulbOutline },
  accesos: { label: 'Portones y accesos', icon: keyOutline },
  limpieza: { label: 'Limpieza', icon: trashOutline },
  areas_comunes: { label: 'Áreas comunes', icon: peopleOutline },
  seguridad: { label: 'Seguridad', icon: shieldCheckmarkOutline },
  otros: { label: 'Otros', icon: ellipsisHorizontalCircleOutline },
};

export const INCIDENT_TYPE_ORDER: IncidentType[] = [
  'agua',
  'alumbrado',
  'accesos',
  'limpieza',
  'areas_comunes',
  'seguridad',
  'otros',
];
