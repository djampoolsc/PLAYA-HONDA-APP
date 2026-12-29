import { DEMO_CREDENTIALS, DEMO_STAFF_CREDENTIALS, DEMO_STAFF_USER, DEMO_USER } from '../../data/mock/user';
import type { AuthSession, LoginCredentials, RegisterPayload, User } from '../../types/auth';
import { RESIDENT_PERMISSIONS } from '../../utils/access';

import { API_CONFIG, ApiError, httpRequest, mockDelay } from './client';

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

interface BackendUser {
  id: number;
  firstName: string;
  lastName: string;
  dni: string;
  email: string;
  phone: string | null;
  role?: { code?: string };
  permissions?: string[];
}

interface BackendLoginData {
  accessToken: string;
  refreshToken: string;
  user: BackendUser;
}

export interface AuthSessionDto {
  id: string;
  current: boolean;
  device: string;
  ipAddress: string | null;
  createdAt: string;
  lastUsedAt: string | null;
  expiresAt: string;
}

function mapBackendUser(user: BackendUser): User {
  return {
    id: String(user.id),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone ?? '',
    dni: user.dni,
    propertyNumber: '',
    ...(user.role?.code ? { roleCode: user.role.code } : {}),
    ...(user.permissions ? { permissions: user.permissions } : {}),
  };
}

function createMockSession(user: User): AuthSession {
  return {
    token: `mock-token-${user.id}`,
    refreshToken: `mock-refresh-token-${user.id}`,
    user,
  };
}

async function mockLogin(credentials: LoginCredentials): Promise<AuthSession> {
  await mockDelay();
  const identifier = credentials.identifier.trim().toLowerCase();
  const isResident = identifier === DEMO_CREDENTIALS.identifier || identifier === DEMO_USER.dni;
  const isStaff =
    identifier === DEMO_STAFF_CREDENTIALS.identifier || identifier === DEMO_STAFF_USER.dni;

  if (isResident && credentials.password === DEMO_CREDENTIALS.password) {
    return createMockSession(DEMO_USER);
  }
  if (isStaff && credentials.password === DEMO_STAFF_CREDENTIALS.password) {
    return createMockSession(DEMO_STAFF_USER);
  }

  throw new ApiError('Usuario o contraseña incorrectos.', 401);
}

async function mockRegister(payload: RegisterPayload): Promise<AuthSession> {
  await mockDelay(600);
  const user: User = {
    id: `usr-${Date.now()}`,
    firstName: payload.firstName.trim(),
    lastName: payload.lastName.trim(),
    email: payload.email.trim().toLowerCase(),
    phone: payload.phone.trim(),
    dni: payload.dni.trim(),
    propertyNumber: payload.propertyNumber.trim().toUpperCase(),
    roleCode: 'RESIDENT',
    permissions: RESIDENT_PERMISSIONS,
  };

  return createMockSession(user);
}

/**
 * Servicio de autenticación.
 * En modo 'mock' trabaja con datos de demostración.
 * En modo 'http' llama a los endpoints de NestJS: POST /auth/login y POST /auth/register.
 */
export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    if (API_CONFIG.mode === 'http') {
      const response = await httpRequest<ApiEnvelope<BackendLoginData>>('/auth/login', {
        method: 'POST',
        body: credentials,
      });
      if (!response?.data?.accessToken) {
        throw new ApiError(
          'El servidor no devolvió una sesión válida. Revisa que VITE_API_BASE_URL apunte a la API (…/api/v1).',
          0,
        );
      }
      return {
        token: response.data.accessToken,
        refreshToken: response.data.refreshToken,
        user: mapBackendUser(response.data.user),
      };
    }
    return mockLogin(credentials);
  },

  async refresh(refreshToken: string): Promise<{ accessToken: string; refreshToken: string } | null> {
    if (API_CONFIG.mode !== 'http') {
      return null;
    }
    try {
      const response = await httpRequest<ApiEnvelope<{ accessToken: string; refreshToken: string }>>(
        '/auth/refresh',
        { method: 'POST', body: { refreshToken } },
      );
      return response.data;
    } catch {
      return null;
    }
  },

  async logout(refreshToken: string): Promise<void> {
    if (API_CONFIG.mode !== 'http') {
      return;
    }
    try {
      await httpRequest<unknown>('/auth/logout', {
        method: 'POST',
        body: { refreshToken },
      });
    } catch {
      // El cierre local sigue siendo válido aunque el servidor no responda.
    }
  },

  async getSessions(): Promise<AuthSessionDto[]> {
    if (API_CONFIG.mode !== 'http') {
      return [];
    }
    const response = await httpRequest<ApiEnvelope<AuthSessionDto[]>>('/auth/sessions');
    return response.data;
  },

  async revokeSession(sessionId: string): Promise<void> {
    if (API_CONFIG.mode !== 'http') {
      return;
    }
    await httpRequest<unknown>(`/auth/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
    });
  },

  async revokeAllSessions(): Promise<void> {
    if (API_CONFIG.mode !== 'http') {
      return;
    }
    await httpRequest<unknown>('/auth/sessions', { method: 'DELETE' });
  },

  async register(payload: RegisterPayload): Promise<void> {
    if (API_CONFIG.mode === 'http') {
      const { propertyNumber, ...userData } = payload;
      await httpRequest<unknown>('/auth/register', {
        method: 'POST',
        body: {
          ...userData,
          propertyCode: propertyNumber.trim(),
        },
      });
      return;
    }
    await mockRegister(payload);
  },

  /**
   * Solicita el envío de instrucciones para restablecer la contraseña.
   * En modo 'mock' no se envía ningún correo real.
   */
  async requestPasswordReset(email: string): Promise<{ message: string }> {
    if (API_CONFIG.mode === 'http') {
      return httpRequest<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: { email },
      });
    }
    await mockDelay(600);
    return { message: 'Solicitud registrada.' };
  },

  async resetPassword(token: string, newPassword: string): Promise<void> {
    if (API_CONFIG.mode === 'http') {
      await httpRequest<unknown>('/auth/reset-password', {
        method: 'POST',
        body: { token, newPassword },
      });
      return;
    }
    await mockDelay(600);
  },

  async exportData(): Promise<Record<string, unknown>> {
    if (API_CONFIG.mode === 'http') {
      const response = await httpRequest<ApiEnvelope<Record<string, unknown>>>('/auth/export');
      return response.data;
    }
    return {};
  },

  async deleteAccount(password: string): Promise<void> {
    if (API_CONFIG.mode === 'http') {
      await httpRequest<unknown>('/auth/account', {
        method: 'DELETE',
        body: { password },
      });
      return;
    }
    await mockDelay(600);
  },
};
