import { createHash, randomBytes } from 'node:crypto';

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
  type OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import argon2 from 'argon2';
import { DataSource, IsNull, Repository } from 'typeorm';

import { ROLE_CODES } from '../../common/constants/access-control.constants.js';
import { AUDIT_ACTIONS } from '../../common/constants/audit-actions.constants.js';
import type {
  AuthenticatedUser,
} from '../../common/interfaces/authenticated-user.interface.js';
import type { RequestContext } from '../../common/utils/request-context.js';
import { getAuthConfig } from '../../config/auth.config.js';
import { APP_CONNECTION } from '../../database/connection-names.js';
import {
  PropertyLinkStatus,
  PropertyVerificationMethod,
  UserStatus,
} from '../../database/app/entities/enums.js';
import { PasswordResetToken } from '../../database/app/entities/password-reset-token.entity.js';
import { PropertyLink } from '../../database/app/entities/property-link.entity.js';
import { Role } from '../../database/app/entities/role.entity.js';
import { Session } from '../../database/app/entities/session.entity.js';
import { User } from '../../database/app/entities/user.entity.js';
import { OriginalPropertiesQueryService } from '../../integrations/original-database/original-properties-query.service.js';
import { AuditService } from '../audit/audit.service.js';
import {
  extractPermissionCodes,
  toPublicUser,
  type PublicUser,
} from '../users/user.mapper.js';
import type { AccessTokenPayload, AuthTokens } from './auth.types.js';
import type { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RefreshTokenDto } from './dto/refresh-token.dto.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { ResetPasswordDto } from './dto/reset-password.dto.js';

const ARGON2_OPTIONS = { type: argon2.argon2id } as const;
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

interface VerifiedProperty {
  originalOwnerId: number;
  originalPropertyCode: string;
}

export interface RegisterResult {
  user: PublicUser;
  propertyLinkRequested: boolean;
}

export type LoginResult = AuthTokens & { user: PublicUser };

export interface AuthProfile {
  id: number;
  firstName: string;
  lastName: string;
  dni: string | null;
  email: string;
  phone: string | null;
  status: UserStatus;
  role: { id: number; code: string; name: string };
  permissions: string[];
}

function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function isDuplicateKeyError(error: unknown): boolean {
  const driverError = (
    error as { driverError?: { code?: string; errno?: number } } | null
  )?.driverError;
  return driverError?.code === 'ER_DUP_ENTRY' || driverError?.errno === 1062;
}

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);
  private dummyPasswordHash = '';

  constructor(
    @InjectRepository(User, APP_CONNECTION)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(Role, APP_CONNECTION)
    private readonly rolesRepository: Repository<Role>,
    @InjectRepository(Session, APP_CONNECTION)
    private readonly sessionsRepository: Repository<Session>,
    @InjectRepository(PasswordResetToken, APP_CONNECTION)
    private readonly passwordResetRepository: Repository<PasswordResetToken>,
    @InjectDataSource(APP_CONNECTION)
    private readonly dataSource: DataSource,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
    private readonly originalProperties: OriginalPropertiesQueryService,
  ) {}

  async onModuleInit(): Promise<void> {
    // Hash ficticio para verificar siempre una contraseña, aunque el usuario no exista.
    this.dummyPasswordHash = await argon2.hash(randomBytes(24).toString('hex'), ARGON2_OPTIONS);
  }

  async register(dto: RegisterDto, context?: RequestContext): Promise<RegisterResult> {
    const email = dto.email.trim().toLowerCase();
    const dni = dto.dni.trim();
    const firstName = dto.firstName.trim();
    const lastName = dto.lastName.trim();
    const phone = dto.phone?.trim() || null;

    const existing = await this.usersRepository.findOne({ where: [{ email }, { dni }] });
    if (existing) {
      throw new ConflictException('Ya existe una cuenta o solicitud con ese correo o DNI.');
    }

    const propertyLookup = (dto.propertyCode ?? dto.partida ?? '').trim();
    let verifiedProperty: VerifiedProperty | null = null;
    if (propertyLookup.length > 0) {
      verifiedProperty = await this.verifyOwnerProperty(dni, propertyLookup);
      if (!verifiedProperty) {
        throw new BadRequestException(
          'No pudimos verificar el DNI con la propiedad indicada. Revisa los datos o consulta con administración.',
        );
      }
    }

    const residentRole = await this.rolesRepository.findOne({
      where: { code: ROLE_CODES.RESIDENT },
    });
    if (!residentRole) {
      throw new Error('El rol RESIDENT no está configurado. Ejecuta las semillas.');
    }

    const passwordHash = await this.hashPassword(dto.password);

    try {
      const createdUser = await this.dataSource.transaction(async (manager) => {
        const user = manager.create(User, {
          roleId: residentRole.id,
          firstName,
          lastName,
          dni,
          email,
          phone,
          passwordHash,
          status: UserStatus.PENDING,
          lastLoginAt: null,
        });
        await manager.save(user);

        if (verifiedProperty) {
          await manager.save(
            manager.create(PropertyLink, {
              userId: user.id,
              originalOwnerId: verifiedProperty.originalOwnerId,
              originalPropertyCode: verifiedProperty.originalPropertyCode,
              verificationMethod: PropertyVerificationMethod.DOCUMENT_AND_PROPERTY,
              status: PropertyLinkStatus.PENDING,
              reviewedByUserId: null,
              reviewedAt: null,
              rejectionReason: null,
            }),
          );
        }

        await this.auditService.record({
          userId: user.id,
          action: AUDIT_ACTIONS.AUTH_REGISTER,
          module: 'auth',
          entityType: 'User',
          entityId: user.id,
          description: 'Solicitud de registro creada',
          metadata: {
            status: UserStatus.PENDING,
            propertyLinkRequested: Boolean(verifiedProperty),
          },
          context,
          manager,
        });

        user.role = residentRole;
        return user;
      });

      return {
        user: toPublicUser(createdUser),
        propertyLinkRequested: Boolean(verifiedProperty),
      };
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictException('Ya existe una cuenta o solicitud con ese correo o DNI.');
      }
      throw error;
    }
  }

  async login(dto: LoginDto, context?: RequestContext): Promise<LoginResult> {
    const identifier = dto.identifier.trim();
    const lookup = identifier.includes('@') ? identifier.toLowerCase() : identifier;

    const user = await this.usersRepository.findOne({
      where: [{ email: lookup }, { dni: identifier }],
      relations: { role: { rolePermissions: { permission: true } } },
    });

    const passwordValid = await this.verifyPassword(
      user?.passwordHash ?? this.dummyPasswordHash,
      dto.password,
    );

    if (!user || !passwordValid) {
      await this.auditService.record({
        userId: user?.id ?? null,
        action: AUDIT_ACTIONS.AUTH_LOGIN_FAILED,
        module: 'auth',
        description: 'Intento de inicio de sesión fallido',
        metadata: { reason: 'invalid_credentials' },
        context,
      });
      throw new UnauthorizedException('Credenciales inválidas.');
    }

    if (user.status !== UserStatus.ACTIVE) {
      await this.auditService.record({
        userId: user.id,
        action: AUDIT_ACTIONS.AUTH_LOGIN_BLOCKED,
        module: 'auth',
        entityType: 'User',
        entityId: user.id,
        description: 'Inicio de sesión bloqueado por estado de la cuenta',
        metadata: { status: user.status },
        context,
      });

      if (user.status === UserStatus.PENDING) {
        throw new ForbiddenException('Tu cuenta está pendiente de aprobación.');
      }
      throw new ForbiddenException('Tu cuenta no está activa. Consulta con administración.');
    }

    const auth = getAuthConfig(this.configService);
    const now = new Date();
    const refreshToken = this.generateRefreshToken();

    const session = await this.dataSource.transaction(async (manager) => {
      const created = manager.create(Session, {
        userId: user.id,
        refreshTokenHash: sha256Hex(refreshToken),
        expiresAt: new Date(now.getTime() + auth.refreshTtlSeconds * 1000),
        revokedAt: null,
        lastUsedAt: now,
        ipAddress: context?.ipAddress ?? null,
        userAgent: context?.userAgent ?? null,
      });
      await manager.save(created);

      await manager.update(User, user.id, { lastLoginAt: now });

      await this.auditService.record({
        userId: user.id,
        action: AUDIT_ACTIONS.AUTH_LOGIN,
        module: 'auth',
        entityType: 'User',
        entityId: user.id,
        description: 'Inicio de sesión correcto',
        metadata: { role: user.role.code },
        context,
        manager,
      });

      return created;
    });

    const accessToken = await this.signAccessToken(user.id, session.id, user.role.code);

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: auth.accessTtlSeconds,
      user: toPublicUser(user, extractPermissionCodes(user.role)),
    };
  }

  async refresh(dto: RefreshTokenDto, context?: RequestContext): Promise<LoginResult> {
    const tokenHash = sha256Hex(dto.refreshToken.trim());
    const auth = getAuthConfig(this.configService);

    const outcome = await this.dataSource.transaction(async (manager) => {
      const session = await manager.findOne(Session, {
        where: { refreshTokenHash: tokenHash },
        relations: { user: { role: { rolePermissions: { permission: true } } } },
      });

      if (!session) {
        return null;
      }

      const now = new Date();

      // Un refresh token ya revocado indica posible robo: se cierran todas sus sesiones.
      if (session.revokedAt) {
        await manager.update(
          Session,
          { userId: session.userId, revokedAt: IsNull() },
          { revokedAt: now },
        );
        await this.auditService.record({
          userId: session.userId,
          action: AUDIT_ACTIONS.AUTH_REFRESH_REUSE_DETECTED,
          module: 'auth',
          entityType: 'User',
          entityId: session.userId,
          description: 'Reutilización de refresh token detectada; se revocaron las sesiones activas',
          context,
          manager,
        });
        return null;
      }

      if (
        session.expiresAt.getTime() <= now.getTime() ||
        session.user.status !== UserStatus.ACTIVE
      ) {
        return null;
      }

      // Rotación atómica: solo una petición puede revocar la sesión anterior.
      const rotation = await manager.update(
        Session,
        { id: session.id, revokedAt: IsNull() },
        { revokedAt: now, lastUsedAt: now },
      );
      if (rotation.affected !== 1) {
        return null;
      }

      const refreshToken = this.generateRefreshToken();
      const newSession = manager.create(Session, {
        userId: session.userId,
        refreshTokenHash: sha256Hex(refreshToken),
        expiresAt: new Date(now.getTime() + auth.refreshTtlSeconds * 1000),
        revokedAt: null,
        lastUsedAt: now,
        ipAddress: context?.ipAddress ?? session.ipAddress,
        userAgent: context?.userAgent ?? session.userAgent,
      });
      await manager.save(newSession);

      const accessToken = await this.signAccessToken(
        session.userId,
        newSession.id,
        session.user.role.code,
      );

      return {
        accessToken,
        refreshToken,
        tokenType: 'Bearer' as const,
        expiresIn: auth.accessTtlSeconds,
        user: toPublicUser(session.user, extractPermissionCodes(session.user.role)),
      };
    });

    if (!outcome) {
      throw new UnauthorizedException('Sesión no válida o expirada. Inicia sesión de nuevo.');
    }

    return outcome;
  }

  async logout(
    user: AuthenticatedUser,
    refreshToken: string | undefined,
    context?: RequestContext,
  ): Promise<null> {
    await this.dataSource.transaction(async (manager) => {
      const now = new Date();

      await manager.update(
        Session,
        { id: user.sessionId, userId: user.id, revokedAt: IsNull() },
        { revokedAt: now },
      );

      if (refreshToken) {
        await manager.update(
          Session,
          {
            userId: user.id,
            refreshTokenHash: sha256Hex(refreshToken.trim()),
            revokedAt: IsNull(),
          },
          { revokedAt: now },
        );
      }

      await this.auditService.record({
        userId: user.id,
        action: AUDIT_ACTIONS.AUTH_LOGOUT,
        module: 'auth',
        entityType: 'User',
        entityId: user.id,
        description: 'Cierre de sesión',
        context,
        manager,
      });
    });

    return null;
  }

  async forgotPassword(dto: ForgotPasswordDto, context?: RequestContext): Promise<null> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.usersRepository.findOne({ where: { email } });

    if (user && user.status === UserStatus.ACTIVE) {
      const rawToken = randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

      await this.passwordResetRepository.save(
        this.passwordResetRepository.create({
          userId: user.id,
          tokenHash: sha256Hex(rawToken),
          expiresAt,
          usedAt: null,
        }),
      );

      // El envío del token por correo se integrará más adelante.
      // El token en claro nunca se guarda, se devuelve ni se escribe en los logs.
      await this.auditService.record({
        userId: user.id,
        action: AUDIT_ACTIONS.AUTH_PASSWORD_RESET_REQUESTED,
        module: 'auth',
        entityType: 'User',
        entityId: user.id,
        description: 'Solicitud de recuperación de contraseña',
        context,
      });
    }

    return null;
  }

  async resetPassword(dto: ResetPasswordDto, context?: RequestContext): Promise<null> {
    const tokenHash = sha256Hex(dto.token.trim());
    const record = await this.passwordResetRepository.findOne({
      where: { tokenHash },
      relations: { user: true },
    });

    if (
      !record ||
      record.usedAt ||
      record.expiresAt.getTime() <= Date.now() ||
      record.user.status !== UserStatus.ACTIVE
    ) {
      throw new BadRequestException('El enlace de recuperación no es válido o expiró.');
    }

    const passwordHash = await this.hashPassword(dto.newPassword);

    await this.dataSource.transaction(async (manager) => {
      const now = new Date();
      const used = await manager.update(
        PasswordResetToken,
        { id: record.id, usedAt: IsNull() },
        { usedAt: now },
      );
      if (used.affected !== 1) {
        throw new BadRequestException('El enlace de recuperación no es válido o expiró.');
      }

      await manager.update(User, record.userId, { passwordHash });
      await manager.update(
        Session,
        { userId: record.userId, revokedAt: IsNull() },
        { revokedAt: now },
      );

      await this.auditService.record({
        userId: record.userId,
        action: AUDIT_ACTIONS.AUTH_PASSWORD_RESET,
        module: 'auth',
        entityType: 'User',
        entityId: record.userId,
        description: 'Contraseña restablecida',
        context,
        manager,
      });
    });

    return null;
  }

  getProfile(user: AuthenticatedUser): AuthProfile {
    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      dni: user.dni,
      email: user.email,
      phone: user.phone,
      status: user.status,
      role: user.role,
      permissions: user.permissions,
    };
  }

  /** Usado por JwtAuthGuard en cada petición autenticada. */
  async resolveAuthenticatedUser(
    sessionId: string,
    userId: number,
  ): Promise<AuthenticatedUser | null> {
    const session = await this.sessionsRepository.findOne({
      where: { id: sessionId },
      relations: { user: { role: { rolePermissions: { permission: true } } } },
    });

    if (!session || session.userId !== userId || session.revokedAt) {
      return null;
    }
    if (session.expiresAt.getTime() <= Date.now()) {
      return null;
    }

    const user = session.user;
    if (!user || user.status !== UserStatus.ACTIVE) {
      return null;
    }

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
      permissions: extractPermissionCodes(user.role),
      sessionId: session.id,
    };
  }

  private async verifyOwnerProperty(
    dni: string,
    propertyLookup: string,
  ): Promise<VerifiedProperty | null> {
    let property;
    try {
      property = await this.originalProperties.findActiveOwnership(dni, propertyLookup);
    } catch (error) {
      this.logger.error('No se pudo verificar la propiedad en la base original', {
        error: error instanceof Error ? error.message : String(error),
      });
      throw new ServiceUnavailableException(
        'No se pudo verificar la propiedad en este momento. Intenta más tarde.',
      );
    }

    if (!property) {
      return null;
    }

    return {
      originalOwnerId: property.ownerId,
      originalPropertyCode: property.propertyCode,
    };
  }

  private async hashPassword(password: string): Promise<string> {
    return argon2.hash(password, ARGON2_OPTIONS);
  }

  private async verifyPassword(hash: string, password: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, password);
    } catch {
      return false;
    }
  }

  private generateRefreshToken(): string {
    return randomBytes(48).toString('base64url');
  }

  private async signAccessToken(
    userId: number,
    sessionId: string,
    roleCode: string,
  ): Promise<string> {
    const payload: AccessTokenPayload = {
      sub: userId,
      sid: sessionId,
      role: roleCode,
      type: 'access',
    };
    return this.jwtService.signAsync(payload);
  }
}
