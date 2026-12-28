import type { AuthSession } from '../../types/auth';

export type ApiMode = 'mock' | 'http';

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PaginatedData<T> {
  items: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

const env = import.meta.env;

/**
 * Configuración base del cliente API.
 * - mode 'mock': usa los datos de demostración de src/data/mock.
 * - mode 'http': llama al backend NestJS en VITE_API_BASE_URL.
 */
export const API_CONFIG = {
  baseUrl: (env.VITE_API_BASE_URL as string | undefined) ?? '/api/v1',
  mode: ((env.VITE_API_MODE as ApiMode | undefined) ?? 'mock') as ApiMode,
} as const;

export const SESSION_STORAGE_KEY = 'playa-honda.session';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/** Simula la latencia de red en los servicios de demostración. */
export function mockDelay(ms = 450): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function getStoredToken(): string | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    return parsed.token ?? null;
  } catch {
    return null;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
}

/**
 * Cliente HTTP genérico preparado para NestJS.
 * Agrega el token de sesión y normaliza los errores como ApiError.
 */
export async function httpRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, headers = {} } = options;
  const token = getStoredToken();
  const url = `${API_CONFIG.baseUrl}${path.startsWith('/') ? path : `/${path}`}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. Revisa tu conexión.', 0);
  }

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const message =
      typeof data === 'object' && data !== null && 'message' in data
        ? String((data as { message: unknown }).message)
        : 'Ocurrió un error al procesar la solicitud.';
    throw new ApiError(message, response.status);
  }

  return data as T;
}
