import { MOCK_NEWS } from '../../data/mock/news';
import type { NewsCategory, NewsItem } from '../../types/news';

import { API_CONFIG, ApiError, httpRequest, mockDelay } from './client';
import type { ApiEnvelope, PaginatedData } from './client';

interface BackendNews {
  id: number;
  title: string;
  summary: string;
  content: string;
  imageUrl: string | null;
  category: string;
  author: { id: number; firstName: string; lastName: string } | null;
  isFeatured: boolean;
  publishedAt: string | null;
  createdAt: string;
}

const CATEGORY_MAP: Record<string, NewsCategory> = {
  COMUNICADOS: 'comunicados',
  SEGURIDAD: 'seguridad',
  MANTENIMIENTO: 'mantenimiento',
  EVENTOS: 'eventos',
  ADMINISTRACION: 'administracion',
  INFORMACION_GENERAL: 'informacion',
};

function mapNews(item: BackendNews): NewsItem {
  const paragraphs = item.content
    .replace(/<[^>]+>/g, '')
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return {
    id: String(item.id),
    title: item.title,
    summary: item.summary,
    content: paragraphs.length > 0 ? paragraphs : [item.content],
    category: CATEGORY_MAP[item.category] ?? 'informacion',
    publishedAt: (item.publishedAt ?? item.createdAt).slice(0, 10),
    author: item.author ? `${item.author.firstName} ${item.author.lastName}` : 'Administración',
    featured: item.isFeatured,
  };
}

function cloneNews(item: NewsItem): NewsItem {
  return { ...item, content: [...item.content] };
}

/**
 * Servicio de noticias y comunicados del condominio.
 * En modo 'mock' usa los datos de demostración.
 * En modo 'http' llama a NestJS: GET /news y GET /news/:id.
 */
export const newsService = {
  async getNews(): Promise<NewsItem[]> {
    if (API_CONFIG.mode === 'http') {
      const response = await httpRequest<ApiEnvelope<PaginatedData<BackendNews>>>('/news?limit=100');
      return response.data.items.map(mapNews);
    }
    await mockDelay(450);
    return [...MOCK_NEWS].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).map((item) => cloneNews(item));
  },

  async getNewsById(id: string): Promise<NewsItem | null> {
    if (API_CONFIG.mode === 'http') {
      try {
        const response = await httpRequest<ApiEnvelope<BackendNews>>(`/news/${encodeURIComponent(id)}`);
        return mapNews(response.data);
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          return null;
        }
        throw error;
      }
    }
    await mockDelay(400);
    const found = MOCK_NEWS.find((item) => item.id === id);
    return found ? cloneNews(found) : null;
  },
};
