import {
  businessOutline,
  calendarOutline,
  constructOutline,
  informationCircleOutline,
  megaphoneOutline,
  shieldCheckmarkOutline,
} from 'ionicons/icons';

import type { NewsCategory, NewsItem } from '../types/news';

export type NewsCategoryTone = 'info' | 'danger' | 'warning' | 'teal' | 'default';

export const NEWS_CATEGORY_META: Record<NewsCategory, { label: string; tone: NewsCategoryTone; icon: string }> = {
  comunicados: { label: 'Comunicados', tone: 'info', icon: megaphoneOutline },
  seguridad: { label: 'Seguridad', tone: 'danger', icon: shieldCheckmarkOutline },
  mantenimiento: { label: 'Mantenimiento', tone: 'warning', icon: constructOutline },
  eventos: { label: 'Eventos', tone: 'teal', icon: calendarOutline },
  administracion: { label: 'Administración', tone: 'default', icon: businessOutline },
  informacion: { label: 'Información general', tone: 'default', icon: informationCircleOutline },
};

/** Orden de las categorías en los filtros. */
export const NEWS_CATEGORY_ORDER: NewsCategory[] = [
  'comunicados',
  'seguridad',
  'mantenimiento',
  'eventos',
  'administracion',
  'informacion',
];

/** Tiempo estimado de lectura en minutos. */
export function getReadTime(item: Pick<NewsItem, 'content'>): number {
  const words = item.content.join(' ').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}
