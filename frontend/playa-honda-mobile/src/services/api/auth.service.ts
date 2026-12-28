import { DEMO_CREDENTIALS, DEMO_USER } from '../../data/mock/user';
import type { AuthSession, LoginCredentials, RegisterPayload, User } from '../../types/auth';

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
}

interface BackendLoginData {
  accessToken: string;
  user: BackendUser;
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
  };
}

function createMockSession(user: User): AuthSession {
  return {
    token: `mock-token-${user.id}`,
    user,
  };
}

async function mockLogin(credentials: LoginCredentials): Promise<AuthSession> {
  await mockDelay();
  const identifier = credentials.identifier.trim().toLowerCase();
  const validIdentifier = identifier === DEMO_CREDENTIALS.identifier || identifier === DEMO_USER.dni;

  if (!validIdentifier || credentials.password !== DEMO_CREDENTIALS.password) {
    throw new ApiError('Usuario o contraseña incorrectos.', 401);
  }

  return createMockSession(DEMO_USER);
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
      return { token: response.data.accessToken, user: mapBackendUser(response.data.user) };
    }
    return mockLogin(credentials);
  },

  async register(payload: RegisterPayload): Promise<AuthSession> {
    if (API_CONFIG.mode === 'http') {
      const { propertyNumber, ...userData } = payload;
      return httpRequest<AuthSession>('/auth/register', {
        method: 'POST',
        body: {
          ...userData,
          propertyCode: propertyNumber.trim(),
        },
      });
    }
    return mockRegister(payload);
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
};
