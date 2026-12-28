import type { News } from '../../database/app/entities/news.entity.js';
import type { NewsDto } from './news.types.js';

/** Convierte la entidad News en la respuesta pública de la API. */
export function toNewsDto(news: News): NewsDto {
  return {
    id: news.id,
    title: news.title,
    summary: news.summary,
    content: news.content,
    imageUrl: news.imageUrl,
    category: news.category,
    authorUserId: news.authorUserId,
    author: news.author
      ? {
          id: news.author.id,
          firstName: news.author.firstName,
          lastName: news.author.lastName,
        }
      : null,
    status: news.status,
    isFeatured: news.isFeatured,
    publishedAt: news.publishedAt,
    createdAt: news.createdAt,
    updatedAt: news.updatedAt,
  };
}
