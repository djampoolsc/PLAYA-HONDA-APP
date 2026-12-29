import type { AuthSession } from '../../types/auth';
import {
  persistStoredSession,
  readStoredSession,
  SESSION_STORAGE_KEY,
} from './session-storage';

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

export class ApiError extends Error {
  status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const CACHEABLE_PREFIXES = [
  '/complaints',
  '/incidents',
  '/observations',
  '/suggestions',
  '/visitors',
  '/news',
  '/receipts',
  '/properties',
  '/services',
];

function isCacheableGet(path: string, method: string): boolean {
  return method === 'GET' && CACHEABLE_PREFIXES.some((prefix) => path.startsWith(prefix));
}

function cacheKey(path: string): string {
  return `playa-honda.cache:${path}`;
}

function readCache(path: string): unknown | null {
  try {
    const raw = localStorage.getItem(cacheKey(path));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCache(path: string, data: unknown): void {
  try {
    localStorage.setItem(cacheKey(path), JSON.stringify(data));
  } catch {
    // La caché offline es opcional.
  }
}

/** Simula la latencia de red en los servicios de demostración. */
export function mockDelay(ms = 450): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export async function uploadAndAttach(
  dataUrl: string,
  entityPath: 'complaints' | 'incidents' | 'observations' | 'suggestions',
  entityId: number,
): Promise<void> {
  const uploadId = await uploadFile(dataUrl);
  await httpRequest<unknown>(`/${entityPath}/${entityId}/attachments`, {
    method: 'POST',
    body: { fileId: uploadId },
  });
}

export async function uploadFile(dataUrl: string): Promise<number> {
  const blob = await fetch(dataUrl).then((response) => response.blob());
  const extension = blob.type === 'image/png'
    ? 'png'
    : blob.type === 'image/webp'
      ? 'webp'
      : 'jpg';
  const formData = new FormData();
  formData.append('file', blob, `evidencia-${Date.now()}.${extension}`);

  const upload = await httpRequest<ApiEnvelope<{ id: number }>>('/uploads', {
    method: 'POST',
    formData,
  });

  return upload.data.id;
}

export async function getStoredToken(): Promise<string | null> {
  const session = await readStoredSession();
  return session?.token ?? null;
}

export async function getStoredRefreshToken(): Promise<string | null> {
  const session = await readStoredSession();
  return session?.refreshToken ?? null;
}

async function persistRenewedSession(accessToken: string, refreshToken: string): Promise<void> {
  try {
    const parsed = await readStoredSession();
    if (!parsed) return;
    await persistStoredSession({ ...parsed, token: accessToken, refreshToken });
  } catch {
    // Si el almacenamiento falla, la sesión seguirá activa hasta la próxima petición.
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  formData?: FormData;
}

/**
 * Cliente HTTP genérico preparado para NestJS.
 * Agrega el token de sesión y normaliza los errores como ApiError.
 */
export async function httpRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, formData, headers = {} } = options;
  const token = await getStoredToken();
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
      ...(formData !== undefined
        ? { body: formData }
        : body !== undefined
          ? { body: JSON.stringify(body) }
          : {}),
    });
  } catch {
    if (isCacheableGet(path, method)) {
      const cached = readCache(path);
      if (cached !== null) {
        return cached as T;
      }
    }
    throw new ApiError('No se pudo conectar con el servidor. Revisa tu conexión.', 0);
  }

  if (response.status === 401 && path !== '/auth/login' && path !== '/auth/refresh') {
    const refreshToken = await getStoredRefreshToken();
    if (refreshToken) {
      try {
        const refreshResponse = await fetch(`${API_CONFIG.baseUrl}/auth/refresh`, {
          method: 'POST',
          headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
        if (refreshResponse.ok) {
          const refreshPayload = await refreshResponse.json() as ApiEnvelope<{
            accessToken: string;
            refreshToken: string;
          }>;
          if (!refreshPayload?.data?.accessToken) {
            throw new ApiError('El servidor no devolvió una sesión válida.', 0);
          }
          await persistRenewedSession(
            refreshPayload.data.accessToken,
            refreshPayload.data.refreshToken,
          );

          response = await fetch(url, {
            method,
            headers: {
              Accept: 'application/json',
              ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
              Authorization: `Bearer ${refreshPayload.data.accessToken}`,
              ...headers,
            },
            ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
          });
        }
      } catch {
        // Se mantiene el manejo de error normal de la respuesta 401.
      }
    }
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

  if (isCacheableGet(path, method)) {
    writeCache(path, data);
  }
  return data as T;
}
