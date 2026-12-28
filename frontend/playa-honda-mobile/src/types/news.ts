export type NewsCategory = 'comunicados' | 'seguridad' | 'mantenimiento' | 'eventos' | 'administracion' | 'informacion';

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  content: string[];
  category: NewsCategory;
  /** Fecha de publicación en formato AAAA-MM-DD. */
  publishedAt: string;
  author: string;
  /** La noticia destacada se muestra como imagen principal. */
  featured?: boolean;
}

/** Filtro de categoría de la pantalla de noticias. */
export type NewsCategoryFilter = NewsCategory | 'todas';
