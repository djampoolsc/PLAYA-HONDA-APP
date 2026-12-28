import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';

import { ROLE_CODES } from '../../common/constants/access-control.constants.js';
import { AUDIT_ACTIONS } from '../../common/constants/audit-actions.constants.js';
import type { RequestContext } from '../../common/utils/request-context.js';
import { APP_CONNECTION } from '../../database/connection-names.js';
import { Permission } from '../../database/app/entities/permission.entity.js';
import { RolePermission } from '../../database/app/entities/role-permission.entity.js';
import { Role } from '../../database/app/entities/role.entity.js';
import { User } from '../../database/app/entities/user.entity.js';
import { AuditService } from '../audit/audit.service.js';
import type { CreateRoleDto } from './dto/create-role.dto.js';
import type { SetRolePermissionsDto } from './dto/set-role-permissions.dto.js';
import type { UpdateRoleDto } from './dto/update-role.dto.js';
import { extractPermissionCodes } from './user.mapper.js';

const BASE_ROLE_CODES = new Set<string>(Object.values(ROLE_CODES));

export interface RoleResponse {
  id: number;
  code: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissions: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface PermissionResponse {
  id: number;
  code: string;
  module: string;
  action: string;
  description: string | null;
}

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role, APP_CONNECTION)
    private readonly rolesRepository: Repository<Role>,
    @InjectRepository(Permission, APP_CONNECTION)
    private readonly permissionsRepository: Repository<Permission>,
    @InjectRepository(User, APP_CONNECTION)
    private readonly usersRepository: Repository<User>,
    @InjectDataSource(APP_CONNECTION)
    private readonly dataSource: DataSource,
    private readonly auditService: AuditService,
  ) {}

  async listRoles(): Promise<RoleResponse[]> {
    const roles = await this.rolesRepository.find({
      relations: { rolePermissions: { permission: true } },
      order: { code: 'ASC' },
    });
    return roles.map((role) => this.toRoleResponse(role));
  }

  async listPermissions(): Promise<PermissionResponse[]> {
    const permissions = await this.permissionsRepository.find({
      order: { module: 'ASC', code: 'ASC' },
    });
    return permissions.map((permission) => ({
      id: permission.id,
      code: permission.code,
      module: permission.module,
      action: permission.action,
      description: permission.description,
    }));
  }

  async createRole(
    dto: CreateRoleDto,
    actor: { id: number },
    context?: RequestContext,
  ): Promise<RoleResponse> {
    const code = dto.code.trim().toUpperCase();
    const existing = await this.rolesRepository.findOne({ where: { code } });
    if (existing) {
      throw new ConflictException('Ya existe un rol con ese código.');
    }

    const permissions = await this.resolvePermissions(dto.permissionCodes ?? []);

    const role = await this.dataSource.transaction(async (manager) => {
      const created = manager.create(Role, {
        code,
        name: dto.name.trim(),
        description: dto.description?.trim() || null,
      });
      await manager.save(created);

      for (const permission of permissions) {
        await manager.save(
          RolePermission,
          manager.create(RolePermission, {
            roleId: created.id,
            permissionId: permission.id,
          }),
        );
      }

      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.ROLE_CREATED,
        module: 'roles',
        entityType: 'Role',
        entityId: created.id,
        description: 'Rol creado',
        metadata: { code, permissionCodes: permissions.map((permission) => permission.code) },
        context,
        manager,
      });

      return created;
    });

    return this.getRoleResponse(role.id);
  }

  async updateRole(
    roleId: number,
    dto: UpdateRoleDto,
    actor: { id: number },
    context?: RequestContext,
  ): Promise<RoleResponse> {
    const role = await this.findRole(roleId);
    if (role.code === ROLE_CODES.SUPERADMIN) {
      throw new BadRequestException('El rol SUPERADMIN no se puede modificar.');
    }

    if (dto.name !== undefined) {
      role.name = dto.name.trim();
    }
    if (dto.description !== undefined) {
      role.description = dto.description === null ? null : dto.description.trim() || null;
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.update(Role, role.id, {
        name: role.name,
        description: role.description,
      });
      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.ROLE_UPDATED,
        module: 'roles',
        entityType: 'Role',
        entityId: role.id,
        description: 'Rol actualizado',
        metadata: { code: role.code, fields: Object.keys(dto) },
        context,
        manager,
      });
    });

    return this.getRoleResponse(role.id);
  }

  async setPermissions(
    roleId: number,
    dto: SetRolePermissionsDto,
    actor: { id: number },
    context?: RequestContext,
  ): Promise<RoleResponse> {
    const role = await this.rolesRepository.findOne({
      where: { id: roleId },
      relations: { rolePermissions: { permission: true } },
    });
    if (!role) {
      throw new NotFoundException('Rol no encontrado.');
    }
    if (role.code === ROLE_CODES.SUPERADMIN) {
      throw new BadRequestException('El rol SUPERADMIN siempre tiene todos los permisos.');
    }

    const previous = extractPermissionCodes(role);
    const permissions = await this.resolvePermissions(dto.permissionCodes);
    const codes = [...new Set(permissions.map((permission) => permission.code))].sort();

    await this.dataSource.transaction(async (manager) => {
      await manager.delete(RolePermission, { roleId: role.id });

      for (const permission of permissions) {
        await manager.save(
          RolePermission,
          manager.create(RolePermission, {
            roleId: role.id,
            permissionId: permission.id,
          }),
        );
      }

      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.ROLE_PERMISSIONS_UPDATED,
        module: 'roles',
        entityType: 'Role',
        entityId: role.id,
        description: 'Permisos del rol actualizados',
        metadata: { code: role.code, previousPermissions: previous, newPermissions: codes },
        context,
        manager,
      });
    });

    return this.getRoleResponse(role.id);
  }

  async deleteRole(
    roleId: number,
    actor: { id: number },
    context?: RequestContext,
  ): Promise<null> {
    const role = await this.findRole(roleId);

    if (BASE_ROLE_CODES.has(role.code)) {
      throw new BadRequestException('Los roles base no se pueden eliminar.');
    }

    const assignedUsers = await this.usersRepository.count({ where: { roleId: role.id } });
    if (assignedUsers > 0) {
      throw new ConflictException('No se puede eliminar un rol con usuarios asignados.');
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.delete(Role, role.id);
      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.ROLE_DELETED,
        module: 'roles',
        entityType: 'Role',
        entityId: role.id,
        description: 'Rol eliminado',
        metadata: { code: role.code, name: role.name },
        context,
        manager,
      });
    });

    return null;
  }

  private async resolvePermissions(codes: string[]): Promise<Permission[]> {
    const uniqueCodes = [...new Set(codes.map((code) => code.trim()).filter(Boolean))];
    if (uniqueCodes.length === 0) {
      return [];
    }

    const permissions = await this.permissionsRepository.find({
      where: { code: In(uniqueCodes) },
    });

    if (permissions.length !== uniqueCodes.length) {
      const found = new Set(permissions.map((permission) => permission.code));
      const missing = uniqueCodes.filter((code) => !found.has(code));
      throw new BadRequestException(`Permisos inexistentes: ${missing.join(', ')}.`);
    }

    return permissions;
  }

  private async findRole(roleId: number): Promise<Role> {
    const role = await this.rolesRepository.findOne({ where: { id: roleId } });
    if (!role) {
      throw new NotFoundException('Rol no encontrado.');
    }
    return role;
  }

  private async getRoleResponse(roleId: number): Promise<RoleResponse> {
    const role = await this.rolesRepository.findOne({
      where: { id: roleId },
      relations: { rolePermissions: { permission: true } },
    });
    if (!role) {
      throw new NotFoundException('Rol no encontrado.');
    }
    return this.toRoleResponse(role);
  }

  private toRoleResponse(role: Role): RoleResponse {
    return {
      id: role.id,
      code: role.code,
      name: role.name,
      description: role.description,
      isSystem: BASE_ROLE_CODES.has(role.code),
      permissions: extractPermissionCodes(role),
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
    };
  }
}
