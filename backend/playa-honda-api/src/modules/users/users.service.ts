import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Not, Repository } from 'typeorm';

import type { RequestContext } from '../../common/utils/request-context.js';
import { buildPaginatedResult, getPaginationParams, resolveSortField } from '../../common/utils/pagination.js';
import { AUDIT_ACTIONS } from '../../common/constants/audit-actions.constants.js';
import { ROLE_CODES } from '../../common/constants/access-control.constants.js';
import { APP_CONNECTION } from '../../database/connection-names.js';
import {
  PropertyLinkStatus,
  UserStatus,
} from '../../database/app/entities/enums.js';
import { PropertyLink } from '../../database/app/entities/property-link.entity.js';
import { Role } from '../../database/app/entities/role.entity.js';
import { Session } from '../../database/app/entities/session.entity.js';
import { User } from '../../database/app/entities/user.entity.js';
import { AuditService } from '../audit/audit.service.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';
import type { UpdateUserRoleDto } from './dto/update-user-role.dto.js';
import type { UpdateUserStatusDto } from './dto/update-user-status.dto.js';
import type { UsersQueryDto } from './dto/users-query.dto.js';
import {
  extractPermissionCodes,
  toPublicUser,
  type PublicUser,
} from './user.mapper.js';
import type { PaginatedResult } from '../../common/utils/pagination.js';

const SORT_MAP = {
  createdAt: 'user.createdAt',
  email: 'user.email',
  firstName: 'user.firstName',
  lastName: 'user.lastName',
  status: 'user.status',
} as const;

type UserSortKey = keyof typeof SORT_MAP;

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User, APP_CONNECTION)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(Role, APP_CONNECTION)
    private readonly rolesRepository: Repository<Role>,
    @InjectDataSource(APP_CONNECTION)
    private readonly dataSource: DataSource,
    private readonly auditService: AuditService,
  ) {}

  async getMe(userId: number): Promise<PublicUser> {
    const user = await this.findWithRole(userId);
    return toPublicUser(user, extractPermissionCodes(user.role));
  }

  async updateProfile(
    userId: number,
    dto: UpdateProfileDto,
    context?: RequestContext,
  ): Promise<PublicUser> {
    const user = await this.findWithRole(userId);

    if (dto.firstName !== undefined) {
      user.firstName = dto.firstName.trim();
    }
    if (dto.lastName !== undefined) {
      user.lastName = dto.lastName.trim();
    }
    if (dto.phone !== undefined) {
      user.phone = dto.phone === null ? null : dto.phone.trim() || null;
    }

    const changedFields = (['firstName', 'lastName', 'phone'] as const).filter(
      (field) => dto[field] !== undefined,
    );

    await this.dataSource.transaction(async (manager) => {
      await manager.update(User, userId, {
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
      });
      await this.auditService.record({
        userId,
        action: AUDIT_ACTIONS.USER_PROFILE_UPDATED,
        module: 'users',
        entityType: 'User',
        entityId: userId,
        description: 'Perfil actualizado por el usuario',
        metadata: { fields: changedFields },
        context,
        manager,
      });
    });

    return toPublicUser(user);
  }

  async list(query: UsersQueryDto): Promise<PaginatedResult<PublicUser>> {
    const { page, limit, skip, take } = getPaginationParams(query);

    const qb = this.usersRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.role', 'role');

    const search = query.search?.trim();
    if (search) {
      qb.andWhere(
        '(user.firstName LIKE :term OR user.lastName LIKE :term OR user.email LIKE :term OR user.dni LIKE :term)',
        { term: `%${escapeLike(search)}%` },
      );
    }
    if (query.role?.trim()) {
      qb.andWhere('role.code = :roleCode', { roleCode: query.role.trim().toUpperCase() });
    }
    if (query.status) {
      qb.andWhere('user.status = :status', { status: query.status });
    }

    const sortKey = resolveSortField(
      query.sortBy,
      Object.keys(SORT_MAP) as UserSortKey[],
      'createdAt',
    );
    qb.orderBy(SORT_MAP[sortKey], query.order === 'asc' ? 'ASC' : 'DESC')
      .skip(skip)
      .take(take);

    const [users, total] = await qb.getManyAndCount();
    return buildPaginatedResult(
      users.map((user) => toPublicUser(user)),
      total,
      page,
      limit,
    );
  }

  async getById(userId: number): Promise<PublicUser> {
    const user = await this.findWithRole(userId);
    return toPublicUser(user, extractPermissionCodes(user.role));
  }

  async changeRole(
    actor: { id: number },
    targetId: number,
    dto: UpdateUserRoleDto,
    context?: RequestContext,
  ): Promise<PublicUser> {
    const roleCode = dto.roleCode.trim().toUpperCase();
    const role = await this.rolesRepository.findOne({ where: { code: roleCode } });
    if (!role) {
      throw new NotFoundException('Rol no encontrado.');
    }

    const target = await this.usersRepository.findOne({
      where: { id: targetId },
      relations: { role: true },
    });
    if (!target) {
      throw new NotFoundException('Usuario no encontrado.');
    }

    if (target.id === actor.id) {
      throw new BadRequestException('No puedes cambiar tu propio rol.');
    }

    if (target.roleId === role.id) {
      return toPublicUser(target);
    }

    if (target.role.code === ROLE_CODES.SUPERADMIN && target.status === UserStatus.ACTIVE) {
      const otherSuperadmins = await this.usersRepository.count({
        where: {
          roleId: target.roleId,
          status: UserStatus.ACTIVE,
          id: Not(target.id),
        },
      });
      if (otherSuperadmins === 0) {
        throw new BadRequestException('Debe existir al menos un superadministrador activo.');
      }
    }

    const previousRoleCode = target.role.code;

    await this.dataSource.transaction(async (manager) => {
      await manager.update(User, target.id, { roleId: role.id });
      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.USER_ROLE_CHANGED,
        module: 'users',
        entityType: 'User',
        entityId: target.id,
        description: 'Rol de usuario actualizado',
        metadata: { previousRole: previousRoleCode, newRole: role.code },
        context,
        manager,
      });
    });

    target.roleId = role.id;
    target.role = role;
    return toPublicUser(target);
  }

  async changeStatus(
    actor: { id: number },
    targetId: number,
    dto: UpdateUserStatusDto,
    context?: RequestContext,
  ): Promise<PublicUser> {
    const target = await this.usersRepository.findOne({
      where: { id: targetId },
      relations: { role: true },
    });
    if (!target) {
      throw new NotFoundException('Usuario no encontrado.');
    }

    if (target.id === actor.id) {
      throw new BadRequestException('No puedes cambiar tu propio estado.');
    }

    const newStatus = dto.status;
    if (target.status === newStatus) {
      return toPublicUser(target);
    }

    const previousStatus = target.status;

    if (
      newStatus !== UserStatus.ACTIVE &&
      target.role.code === ROLE_CODES.SUPERADMIN &&
      target.status === UserStatus.ACTIVE
    ) {
      const otherSuperadmins = await this.usersRepository.count({
        where: {
          roleId: target.roleId,
          status: UserStatus.ACTIVE,
          id: Not(target.id),
        },
      });
      if (otherSuperadmins === 0) {
        throw new BadRequestException('Debe existir al menos un superadministrador activo.');
      }
    }

    const now = new Date();

    await this.dataSource.transaction(async (manager) => {
      await manager.update(User, target.id, { status: newStatus });

      if (newStatus === UserStatus.ACTIVE && previousStatus === UserStatus.PENDING) {
        // Al aprobar la cuenta se verifican los vínculos de propiedad pendientes.
        await manager.update(
          PropertyLink,
          { userId: target.id, status: PropertyLinkStatus.PENDING },
          {
            status: PropertyLinkStatus.VERIFIED,
            reviewedByUserId: actor.id,
            reviewedAt: now,
            rejectionReason: null,
          },
        );
      }

      if (newStatus === UserStatus.REJECTED) {
        await manager.update(
          PropertyLink,
          { userId: target.id, status: PropertyLinkStatus.PENDING },
          {
            status: PropertyLinkStatus.REJECTED,
            reviewedByUserId: actor.id,
            reviewedAt: now,
            rejectionReason: 'Solicitud de cuenta rechazada.',
          },
        );
      }

      if (newStatus !== UserStatus.ACTIVE) {
        // Suspender o rechazar invalida las sesiones activas de inmediato.
        await manager.update(
          Session,
          { userId: target.id, revokedAt: IsNull() },
          { revokedAt: now },
        );
      }

      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.USER_STATUS_CHANGED,
        module: 'users',
        entityType: 'User',
        entityId: target.id,
        description: 'Estado de usuario actualizado',
        metadata: { previousStatus, newStatus },
        context,
        manager,
      });
    });

    target.status = newStatus;
    return toPublicUser(target);
  }

  private async findWithRole(userId: number): Promise<User> {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
      relations: { role: { rolePermissions: { permission: true } } },
    });
    if (!user) {
      throw new NotFoundException('Usuario no encontrado.');
    }
    return user;
  }
}
