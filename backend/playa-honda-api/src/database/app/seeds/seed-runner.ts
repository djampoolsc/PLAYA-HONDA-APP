import argon2 from 'argon2';
import type { DataSource } from 'typeorm';

import {
  ALL_PERMISSION_CODES,
  PERMISSION_SEEDS,
  ROLE_CODES,
  ROLE_PERMISSION_SEEDS,
  ROLE_SEEDS,
  type RoleCode,
} from '../../../common/constants/access-control.constants.js';
import { News } from '../entities/news.entity.js';
import { Notification } from '../entities/notification.entity.js';
import { Permission } from '../entities/permission.entity.js';
import { RolePermission } from '../entities/role-permission.entity.js';
import { Role } from '../entities/role.entity.js';
import { User } from '../entities/user.entity.js';
import { NewsCategory, NewsStatus, UserStatus } from '../entities/enums.js';

/** Contraseña ficticia de los usuarios de demostración. Solo para desarrollo y pruebas. */
export const DEMO_SEED_PASSWORD = 'DemoPass123!';

export const DEMO_USERS = [
  {
    roleCode: ROLE_CODES.SUPERADMIN,
    firstName: 'Super',
    lastName: 'Administrador',
    dni: '90000001',
    email: 'superadmin@playahonda.test',
    phone: '900000001',
  },
  {
    roleCode: ROLE_CODES.ADMIN,
    firstName: 'Administrador',
    lastName: 'Demo',
    dni: '90000002',
    email: 'admin@playahonda.test',
    phone: '900000002',
  },
  {
    roleCode: ROLE_CODES.RESIDENT,
    firstName: 'Residente',
    lastName: 'Demo',
    dni: '90000003',
    email: 'residente@playahonda.test',
    phone: '900000003',
  },
  {
    roleCode: ROLE_CODES.SECURITY,
    firstName: 'Seguridad',
    lastName: 'Demo',
    dni: '90000004',
    email: 'seguridad@playahonda.test',
    phone: '900000004',
  },
  {
    roleCode: ROLE_CODES.STAFF,
    firstName: 'Personal',
    lastName: 'Demo',
    dni: '90000005',
    email: 'staff@playahonda.test',
    phone: '900000005',
  },
] as const;

export interface SeedSummary {
  roles: number;
  permissions: number;
  rolePermissions: number;
  users: number;
  news: number;
  notifications: number;
}

/**
 * Inserta datos ficticios de forma idempotente: roles, permisos, usuarios demo,
 * una noticia publicada y una notificación. No usa datos personales reales.
 */
export async function runSeeds(dataSource: DataSource): Promise<SeedSummary> {
  const summary: SeedSummary = {
    roles: 0,
    permissions: 0,
    rolePermissions: 0,
    users: 0,
    news: 0,
    notifications: 0,
  };

  await dataSource.transaction(async (manager) => {
    const roleByCode = new Map<string, Role>();

    for (const seed of ROLE_SEEDS) {
      let role = await manager.findOne(Role, { where: { code: seed.code } });
      if (!role) {
        role = await manager.save(Role, manager.create(Role, seed));
        summary.roles += 1;
      } else if (role.name !== seed.name || role.description !== seed.description) {
        role.name = seed.name;
        role.description = seed.description;
        await manager.save(role);
      }
      roleByCode.set(seed.code, role);
    }

    const permissionByCode = new Map<string, Permission>();

    for (const seed of PERMISSION_SEEDS) {
      let permission = await manager.findOne(Permission, { where: { code: seed.code } });
      if (!permission) {
        permission = await manager.save(Permission, manager.create(Permission, seed));
        summary.permissions += 1;
      }
      permissionByCode.set(seed.code, permission);
    }

    for (const [roleCode, permissionCodes] of Object.entries(ROLE_PERMISSION_SEEDS) as [
      RoleCode,
      readonly string[] | '*',
    ][]) {
      const role = roleByCode.get(roleCode);
      if (!role) {
        throw new Error(`No se encontró el rol ${roleCode} durante la semilla.`);
      }

      const wanted = permissionCodes === '*' ? ALL_PERMISSION_CODES : permissionCodes;
      for (const code of wanted) {
        const permission = permissionByCode.get(code);
        if (!permission) {
          throw new Error(`No se encontró el permiso ${code} durante la semilla.`);
        }

        const existing = await manager.findOne(RolePermission, {
          where: { roleId: role.id, permissionId: permission.id },
        });
        if (!existing) {
          await manager.save(
            RolePermission,
            manager.create(RolePermission, { roleId: role.id, permissionId: permission.id }),
          );
          summary.rolePermissions += 1;
        }
      }

      // Quita permisos que ya no pertenecen al rol según la configuración actual.
      const rolePermissions = await manager.find(RolePermission, { where: { roleId: role.id } });
      const wantedPermissionIds = new Set(
        wanted
          .map((code) => permissionByCode.get(code)?.id)
          .filter((id): id is number => id !== undefined),
      );
      for (const rolePermission of rolePermissions) {
        if (!wantedPermissionIds.has(rolePermission.permissionId)) {
          await manager.remove(rolePermission);
        }
      }
    }

    const userByEmail = new Map<string, User>();

    for (const seed of DEMO_USERS) {
      let user = await manager.findOne(User, { where: { email: seed.email } });
      if (!user) {
        const role = roleByCode.get(seed.roleCode);
        if (!role) {
          throw new Error(`No se encontró el rol ${seed.roleCode} durante la semilla.`);
        }
        const passwordHash = await argon2.hash(DEMO_SEED_PASSWORD, { type: argon2.argon2id });
        user = await manager.save(
          User,
          manager.create(User, {
            roleId: role.id,
            firstName: seed.firstName,
            lastName: seed.lastName,
            dni: seed.dni,
            email: seed.email,
            phone: seed.phone,
            passwordHash,
            status: UserStatus.ACTIVE,
            lastLoginAt: null,
          }),
        );
        summary.users += 1;
      }
      userByEmail.set(seed.email, user);
    }

    const admin = userByEmail.get('admin@playahonda.test');
    const resident = userByEmail.get('residente@playahonda.test');
    const demoNewsTitle = 'Bienvenidos a la nueva app de Playa Honda';

    const existingNews = await manager.findOne(News, { where: { title: demoNewsTitle } });
    if (!existingNews) {
      await manager.save(
        News,
        manager.create(News, {
          title: demoNewsTitle,
          summary: 'Noticia de demostración de la aplicación móvil de Playa Honda.',
          content:
            'Este contenido es ficticio y sirve para probar el módulo de noticias en desarrollo. ' +
            'Aquí se publicarán los comunicados y novedades de la administración.',
          imageUrl: null,
          category: NewsCategory.INFORMACION_GENERAL,
          authorUserId: admin?.id ?? null,
          status: NewsStatus.PUBLISHED,
          isFeatured: true,
          publishedAt: new Date(),
        }),
      );
      summary.news += 1;
    }

    if (resident) {
      const existingNotification = await manager.findOne(Notification, {
        where: { userId: resident.id, type: 'DEMO' },
      });
      if (!existingNotification) {
        await manager.save(
          Notification,
          manager.create(Notification, {
            userId: resident.id,
            title: 'Bienvenido a la app',
            body: 'Tu cuenta de demostración está lista.',
            type: 'DEMO',
            data: { source: 'seed' },
            isRead: false,
            readAt: null,
          }),
        );
        summary.notifications += 1;
      }
    }
  });

  return summary;
}
