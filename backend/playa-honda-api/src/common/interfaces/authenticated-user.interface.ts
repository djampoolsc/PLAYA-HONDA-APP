import type { Request } from 'express';

import type { UserStatus } from '../../database/app/entities/enums.js';

export interface AuthenticatedRole {
  id: number;
  code: string;
  name: string;
}

/** Usuario autenticado que los guards adjuntan a request.user. */
export interface AuthenticatedUser {
  id: number;
  firstName: string;
  lastName: string;
  dni: string | null;
  email: string;
  phone: string | null;
  status: UserStatus;
  role: AuthenticatedRole;
  permissions: string[];
  sessionId: string;
}

export type AuthenticatedRequest = Request & {
  user?: AuthenticatedUser;
  requestId?: string;
};
