import type { NewsCategory, NewsStatus } from '../../database/app/entities/enums.js';

export interface NewsAuthorDto {
  id: number;
  firstName: string;
  lastName: string;
}

export interface NewsDto {
  id: number;
  title: string;
  summary: string;
  content: string;
  imageUrl: string | null;
  category: NewsCategory;
  authorUserId: number | null;
  author: NewsAuthorDto | null;
  status: NewsStatus;
  isFeatured: boolean;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
