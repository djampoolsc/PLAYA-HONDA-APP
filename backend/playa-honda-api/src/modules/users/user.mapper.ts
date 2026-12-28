import type { Role } from '../../database/app/entities/role.entity.js';
import type { User } from '../../database/app/entities/user.entity.js';
import type { UserStatus } from '../../database/app/entities/enums.js';

export interface PublicRole {
  id: number;
  code: string;
  name: string;
}

export interface PublicUser {
  id: number;
  firstName: string;
  lastName: string;
  dni: string | null;
  email: string;
  phone: string | null;
  status: UserStatus;
  role: PublicRole;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt: Date | null;
  permissions?: string[];
}

/** Devuelve solo los campos públicos del usuario; nunca incluye passwordHash. */
export function toPublicUser(user: User, permissions?: string[]): PublicUser {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    dni: user.dni,
    email: user.email,
    phone: user.phone,
    status: user.status,
    role: {
      id: user.role.id,
      code: user.role.code,
      name: user.role.name,
    },
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    lastLoginAt: user.lastLoginAt,
    ...(permissions !== undefined ? { permissions } : {}),
  };
}

/** Extrae códigos de permiso únicos y ordenados desde un rol cargado con sus permisos. */
export function extractPermissionCodes(role?: Role | null): string[] {
  if (!role?.rolePermissions) {
    return [];
  }

  const codes = role.rolePermissions
    .map((rolePermission) => rolePermission.permission?.code)
    .filter((code): code is string => Boolean(code));

  return [...new Set(codes)].sort();
}
