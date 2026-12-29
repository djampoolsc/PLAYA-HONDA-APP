export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dni: string;
  propertyNumber: string;
  avatarUrl?: string;
  roleCode?: string;
  permissions?: string[];
}

export interface LoginCredentials {
  identifier: string;
  password: string;
}

export interface RegisterPayload {
  firstName: string;
  lastName: string;
  dni: string;
  propertyNumber: string;
  email: string;
  phone: string;
  password: string;
}

export interface AuthSession {
  token: string;
  refreshToken?: string;
  user: User;
}
