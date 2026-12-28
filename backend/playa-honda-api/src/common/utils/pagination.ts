import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '../dto/pagination-query.dto.js';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedResult<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
  take: number;
}

/** Normaliza page/limit y calcula skip/take para la consulta. */
export function getPaginationParams(query: { page?: number; limit?: number }): PaginationParams {
  const rawPage = Number.isFinite(query.page) ? Math.trunc(query.page ?? 1) : 1;
  const rawLimit = Number.isFinite(query.limit) ? Math.trunc(query.limit ?? DEFAULT_PAGE_SIZE) : DEFAULT_PAGE_SIZE;
  const page = Math.max(1, rawPage);
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, rawLimit));
  return { page, limit, skip: (page - 1) * limit, take: limit };
}

export function buildPaginationMeta(total: number, page: number, limit: number): PaginationMeta {
  const totalPages = limit > 0 ? Math.ceil(total / limit) : 0;
  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1 && total > 0,
  };
}

export function buildPaginatedResult<T>(
  items: T[],
  total: number,
  page: number,
  limit: number,
): PaginatedResult<T> {
  return {
    items,
    meta: buildPaginationMeta(total, page, limit),
  };
}

/** Devuelve el campo solicitado solo si está en la lista permitida. */
export function resolveSortField<T extends string>(
  requested: string | undefined,
  allowed: readonly T[],
  fallback: T,
): T {
  return requested && (allowed as readonly string[]).includes(requested) ? (requested as T) : fallback;
}
