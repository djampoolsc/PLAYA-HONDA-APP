import { buildPaginatedResult, getPaginationParams, resolveSortField } from './pagination.js';

describe('paginación', () => {
  it('normaliza page y limit', () => {
    expect(getPaginationParams({ page: 3, limit: 25 })).toEqual({
      page: 3,
      limit: 25,
      skip: 50,
      take: 25,
    });
    expect(getPaginationParams({ page: 0, limit: 500 })).toEqual({
      page: 1,
      limit: 100,
      skip: 0,
      take: 100,
    });
    expect(getPaginationParams({})).toEqual({ page: 1, limit: 20, skip: 0, take: 20 });
  });

  it('calcula la metadata de la página', () => {
    expect(buildPaginatedResult(['a', 'b'], 5, 2, 2)).toEqual({
      items: ['a', 'b'],
      meta: {
        page: 2,
        limit: 2,
        total: 5,
        totalPages: 3,
        hasNextPage: true,
        hasPreviousPage: true,
      },
    });
  });

  it('solo acepta campos de ordenamiento permitidos', () => {
    const allowed = ['createdAt', 'title'] as const;
    expect(resolveSortField('title', allowed, 'createdAt')).toBe('title');
    expect(resolveSortField('password', allowed, 'createdAt')).toBe('createdAt');
    expect(resolveSortField(undefined, allowed, 'createdAt')).toBe('createdAt');
  });
});
