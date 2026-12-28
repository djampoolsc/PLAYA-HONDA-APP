/* Cliente HTTP del panel web: sesión, renovación de token y respuestas del backend. */

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '/api/v1').replace(/\/+$/, '');
const STORAGE_KEY = 'ph_web_auth';

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface Paginated<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface SessionRole {
  id: number;
  code: string;
  name: string;
}

export interface SessionUser {
  id: number;
  firstName: string;
  lastName: string;
  dni: string | null;
  email: string;
  phone: string | null;
  status: string;
  role: SessionRole;
  permissions: string[];
  lastLoginAt?: string | null;
}

export interface StoredSession {
  accessToken: string;
  refreshToken: string;
  user: SessionUser;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  user: SessionUser;
}

export class ApiError extends Error {
  readonly status: number;
  readonly errors?: unknown;

  constructor(message: string, status: number, errors?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

/** Permisos que habilitan el acceso al panel de administración. */
export const ADMIN_PERMISSIONS = [
  'users.read',
  'news.manage',
  'complaints.manage',
  'observations.manage',
  'suggestions.manage',
  'incidents.manage',
  'visitors.manage',
  'visitors.validate',
  'properties.manage',
  'audit.read',
  'notifications.manage',
  'roles.manage',
  'admin.manage',
] as const;

export function canAccessAdmin(user: Pick<SessionUser, 'permissions'> | null | undefined): boolean {
  if (!user) return false;
  if ((user.permissions ?? []).some((code) => (ADMIN_PERMISSIONS as readonly string[]).includes(code))) {
    return true;
  }
  return ['ADMIN', 'SUPERADMIN', 'STAFF', 'SECURITY'].includes((user as SessionUser).role?.code ?? '');
}

export function loadSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSession;
    if (!parsed?.accessToken || !parsed?.refreshToken || !parsed?.user) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(session: StoredSession): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  localStorage.removeItem(STORAGE_KEY);
}

type QueryValue = string | number | boolean | undefined | null;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  query?: Record<string, QueryValue>;
  body?: unknown;
  formData?: FormData;
  auth?: boolean;
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

function extractErrorMessage(payload: unknown, fallback: string): { message: string; errors?: unknown } {
  if (typeof payload === 'object' && payload !== null) {
    const record = payload as Record<string, unknown>;
    const rawMessage = record.message;
    if (Array.isArray(rawMessage)) {
      return { message: rawMessage.map(String).join('. '), errors: record.errors };
    }
    if (typeof rawMessage === 'string' && rawMessage.trim()) {
      return { message: rawMessage, errors: record.errors };
    }
  }
  return { message: fallback };
}

async function rawFetch(
  path: string,
  options: RequestOptions,
  accessToken: string | null,
): Promise<Response> {
  const headers = new Headers();
  let body: BodyInit | undefined;

  if (options.formData) {
    body = options.formData;
  } else if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(options.body);
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  try {
    return await fetch(buildUrl(path, options.query), {
      method: options.method ?? 'GET',
      headers,
      body,
    });
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. Revisa tu conexión.', 0);
  }
}

async function parseEnvelope<T>(response: Response): Promise<T> {
  let payload: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const { message, errors } = extractErrorMessage(
      payload,
      response.status === 403
        ? 'No tienes permisos para realizar esta acción.'
        : `Error del servidor (${response.status}).`,
    );
    throw new ApiError(message, response.status, errors);
  }

  if (payload && typeof payload === 'object' && 'data' in payload) {
    return (payload as ApiEnvelope<T>).data;
  }
  return payload as T;
}

let refreshInFlight: Promise<StoredSession | null> | null = null;

async function refreshSession(current: StoredSession): Promise<StoredSession | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const response = await rawFetch(
          '/auth/refresh',
          { method: 'POST', body: { refreshToken: current.refreshToken }, auth: false },
          null,
        );
        if (!response.ok) return null;
        const data = await parseEnvelope<LoginResponse>(response);
        const next: StoredSession = {
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          user: data.user ?? current.user,
        };
        saveSession(next);
        return next;
      } catch {
        return null;
      } finally {
        refreshInFlight = null;
      }
    })();
  }
  return refreshInFlight;
}

/** Ejecuta una petición autenticada y devuelve `data`. Renueva la sesión una vez si vence. */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const authRequired = options.auth !== false;
  const session = loadSession();

  if (authRequired && !session) {
    window.dispatchEvent(new Event('ph:session-expired'));
    throw new ApiError('Tu sesión terminó. Inicia sesión de nuevo.', 401);
  }

  let response = await rawFetch(path, options, authRequired ? session?.accessToken ?? null : null);

  if (response.status === 401 && authRequired && session) {
    const renewed = await refreshSession(session);
    if (renewed) {
      response = await rawFetch(path, options, renewed.accessToken);
    }
    if (!renewed || response.status === 401) {
      clearSession();
      window.dispatchEvent(new Event('ph:session-expired'));
      throw new ApiError('Tu sesión terminó. Inicia sesión de nuevo.', 401);
    }
  }

  return parseEnvelope<T>(response);
}

/** Descarga un archivo protegido (evidencias) y lo abre o guarda en el navegador. */
export async function fetchProtectedFile(fileId: number): Promise<{ blob: Blob; blobUrl: string }> {
  const session = loadSession();
  const response = await rawFetch(`/uploads/${fileId}/download`, {}, session?.accessToken ?? null);
  if (!response.ok) {
    throw new ApiError('No se pudo obtener el archivo.', response.status);
  }
  const blob = await response.blob();
  return { blob, blobUrl: URL.createObjectURL(blob) };
}
