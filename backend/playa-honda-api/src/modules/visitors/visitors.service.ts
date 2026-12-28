import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';

import { AUDIT_ACTIONS } from '../../common/constants/audit-actions.constants.js';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
import { isValidDateKey, todayKey } from '../../common/utils/date-period.js';
import {
  buildPaginationMeta,
  getPaginationParams,
  type PaginatedResult,
} from '../../common/utils/pagination.js';
import type { RequestContext } from '../../common/utils/request-context.js';
import { APP_CONNECTION } from '../../database/connection-names.js';
import { PropertyLinkStatus, VisitorStatus } from '../../database/app/entities/enums.js';
import { PropertyLink } from '../../database/app/entities/property-link.entity.js';
import { Visitor } from '../../database/app/entities/visitor.entity.js';
import { AuditService } from '../audit/audit.service.js';
import type { CreateVisitorDto } from './dto/create-visitor.dto.js';
import type { UpdateVisitorDto } from './dto/update-visitor.dto.js';
import type { ValidateQrDto } from './dto/validate-qr.dto.js';
import type { VisitorsQueryDto, VisitorSortField } from './dto/visitors-query.dto.js';
import { generateAuthorizationCode, normalizeAuthorizationCode } from './visitor-code.util.js';
import { toVisitorDto } from './visitors.mapper.js';
import type { ValidateQrResult, VisitorDto } from './visitors.types.js';

const VISITOR_SORT_COLUMNS: Record<VisitorSortField, string> = {
  createdAt: 'visitor.createdAt',
  visitDate: 'visitor.visitDate',
  fullName: 'visitor.fullName',
  status: 'visitor.status',
};

const EDITABLE_STATUSES: readonly VisitorStatus[] = [
  VisitorStatus.PENDING,
  VisitorStatus.AUTHORIZED,
];

function escapeLikePattern(value: string): string {
  return value.replace(/[!%_]/g, '!$&');
}

@Injectable()
export class VisitorsService {
  constructor(
    @InjectRepository(Visitor, APP_CONNECTION)
    private readonly visitorsRepository: Repository<Visitor>,
    @InjectRepository(PropertyLink, APP_CONNECTION)
    private readonly linksRepository: Repository<PropertyLink>,
    @InjectDataSource(APP_CONNECTION)
    private readonly dataSource: DataSource,
    private readonly auditService: AuditService,
  ) {}

  async list(
    actor: AuthenticatedUser,
    query: VisitorsQueryDto,
  ): Promise<PaginatedResult<VisitorDto>> {
    const { page, limit, skip, take } = getPaginationParams(query);

    const qb = this.visitorsRepository
      .createQueryBuilder('visitor')
      .leftJoinAndSelect('visitor.propertyLink', 'propertyLink');

    if (!this.isManager(actor)) {
      qb.andWhere('(visitor.registeredByUserId = :actorId OR propertyLink.userId = :actorId)', {
        actorId: actor.id,
      });
    }

    if (query.status) {
      qb.andWhere('visitor.status = :status', { status: query.status });
    }
    if (query.propertyLinkId !== undefined) {
      qb.andWhere('visitor.propertyLinkId = :propertyLinkId', {
        propertyLinkId: query.propertyLinkId,
      });
    }
    const propertyCode = query.propertyCode?.trim();
    if (propertyCode) {
      qb.andWhere('propertyLink.originalPropertyCode = :propertyCode', { propertyCode });
    }
    if (query.visitDate !== undefined) {
      qb.andWhere('visitor.visitDate = :visitDate', {
        visitDate: this.assertDateKey(query.visitDate, 'visitDate'),
      });
    }
    if (query.fromDate !== undefined) {
      qb.andWhere('visitor.visitDate >= :fromDate', {
        fromDate: this.assertDateKey(query.fromDate, 'fromDate'),
      });
    }
    if (query.toDate !== undefined) {
      qb.andWhere('visitor.visitDate <= :toDate', {
        toDate: this.assertDateKey(query.toDate, 'toDate'),
      });
    }

    const search = query.search?.trim();
    if (search) {
      const term = `%${escapeLikePattern(search)}%`;
      qb.andWhere(
        "(visitor.fullName LIKE :term ESCAPE '!' OR visitor.documentNumber LIKE :term ESCAPE '!' OR visitor.authorizationCode LIKE :term ESCAPE '!')",
        { term },
      );
    }

    const sortColumn = VISITOR_SORT_COLUMNS[query.sortBy ?? 'createdAt'] ?? 'visitor.createdAt';
    qb.orderBy(sortColumn, query.order === 'asc' ? 'ASC' : 'DESC')
      .addOrderBy('visitor.id', 'DESC')
      .skip(skip)
      .take(take);

    const [visitors, total] = await qb.getManyAndCount();
    return {
      items: visitors.map(toVisitorDto),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async getById(actor: AuthenticatedUser, id: number): Promise<VisitorDto> {
    const visitor = await this.findAccessibleVisitor(actor, id);
    return toVisitorDto(visitor);
  }

  async create(
    actor: AuthenticatedUser,
    dto: CreateVisitorDto,
    context?: RequestContext,
  ): Promise<VisitorDto> {
    const link = await this.resolvePropertyLinkForCreate(actor, dto);
    const visitDate = this.assertDateKey(dto.visitDate, 'visitDate');
    const schedule = this.resolveSchedule(
      dto.estimatedEntryAt,
      dto.estimatedExitAt,
      null,
      null,
    );
    const fullName = dto.fullName.trim();
    if (!fullName) {
      throw new BadRequestException('El nombre completo es obligatorio.');
    }

    // Seguridad, administración o personal registran invitados ya autorizados.
    // Los residentes crean solicitudes pendientes hasta que las autoriza el personal.
    const initialStatus = this.isManager(actor) ? VisitorStatus.AUTHORIZED : VisitorStatus.PENDING;
    const authorizationCode = generateAuthorizationCode();

    const visitorId = await this.dataSource.transaction(async (manager) => {
      const created = manager.create(Visitor, {
        propertyLinkId: link?.id ?? null,
        registeredByUserId: actor.id,
        validatedByUserId: null,
        fullName,
        documentType: this.normalizeOptionalText(dto.documentType),
        documentNumber: this.normalizeOptionalText(dto.documentNumber),
        visitDate,
        estimatedEntryAt: schedule.estimatedEntryAt,
        estimatedExitAt: schedule.estimatedExitAt,
        guestsCount: dto.guestsCount ?? 1,
        observations: this.normalizeOptionalText(dto.observations),
        authorizationCode,
        status: initialStatus,
        checkedInAt: null,
        checkedOutAt: null,
        cancelledAt: null,
      });
      await manager.save(created);

      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.VISITOR_CREATED,
        module: 'visitors',
        entityType: 'Visitor',
        entityId: created.id,
        description: 'Invitado registrado',
        metadata: {
          propertyLinkId: link?.id ?? null,
          status: initialStatus,
          guestsCount: created.guestsCount,
        },
        context,
        manager,
      });

      return created.id;
    });

    return this.getByIdInternal(visitorId);
  }

  async update(
    actor: AuthenticatedUser,
    id: number,
    dto: UpdateVisitorDto,
    context?: RequestContext,
  ): Promise<VisitorDto> {
    if (!this.isManager(actor) && !actor.permissions.includes('visitors.create')) {
      throw new ForbiddenException('No tienes permisos para modificar invitados.');
    }

    const visitor = await this.findAccessibleVisitor(actor, id);
    const isManager = this.isManager(actor);
    const dataFields = [
      'fullName',
      'documentType',
      'documentNumber',
      'visitDate',
      'estimatedEntryAt',
      'estimatedExitAt',
      'guestsCount',
      'observations',
    ] as const;
    const changedFields = dataFields.filter((field) => dto[field] !== undefined);
    const hasDataChanges = changedFields.length > 0;

    if (dto.status !== undefined && !isManager) {
      throw new ForbiddenException('No tienes permisos para cambiar el estado de un invitado.');
    }
    if (!hasDataChanges && dto.status === undefined) {
      throw new BadRequestException('No hay campos para actualizar.');
    }
    if (dto.status !== undefined && visitor.status !== VisitorStatus.PENDING) {
      throw new BadRequestException('Solo se puede autorizar o rechazar un invitado pendiente.');
    }
    if (hasDataChanges && !EDITABLE_STATUSES.includes(visitor.status)) {
      throw new BadRequestException('Solo se pueden modificar invitados pendientes o autorizados.');
    }

    const patch: Partial<Visitor> = {};

    if (dto.status !== undefined) {
      patch.status = dto.status;
    }
    if (dto.fullName !== undefined) {
      const fullName = dto.fullName.trim();
      if (!fullName) {
        throw new BadRequestException('El nombre completo es obligatorio.');
      }
      patch.fullName = fullName;
    }
    if (dto.documentType !== undefined) {
      patch.documentType = this.normalizeOptionalText(dto.documentType);
    }
    if (dto.documentNumber !== undefined) {
      patch.documentNumber = this.normalizeOptionalText(dto.documentNumber);
    }
    if (dto.visitDate !== undefined) {
      patch.visitDate = this.assertDateKey(dto.visitDate, 'visitDate');
    }
    if (dto.estimatedEntryAt !== undefined || dto.estimatedExitAt !== undefined) {
      const schedule = this.resolveSchedule(
        dto.estimatedEntryAt,
        dto.estimatedExitAt,
        visitor.estimatedEntryAt,
        visitor.estimatedExitAt,
      );
      if (dto.estimatedEntryAt !== undefined) {
        patch.estimatedEntryAt = schedule.estimatedEntryAt;
      }
      if (dto.estimatedExitAt !== undefined) {
        patch.estimatedExitAt = schedule.estimatedExitAt;
      }
    }
    if (dto.guestsCount !== undefined) {
      patch.guestsCount = dto.guestsCount;
    }
    if (dto.observations !== undefined) {
      patch.observations = this.normalizeOptionalText(dto.observations);
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.update(Visitor, visitor.id, patch);

      if (dto.status === VisitorStatus.AUTHORIZED) {
        await this.auditService.record({
          userId: actor.id,
          action: AUDIT_ACTIONS.VISITOR_AUTHORIZED,
          module: 'visitors',
          entityType: 'Visitor',
          entityId: visitor.id,
          description: 'Invitado autorizado',
          metadata: {
            previousStatus: visitor.status,
            newStatus: VisitorStatus.AUTHORIZED,
            propertyLinkId: visitor.propertyLinkId,
          },
          context,
          manager,
        });
      } else if (dto.status === VisitorStatus.REJECTED) {
        await this.auditService.record({
          userId: actor.id,
          action: AUDIT_ACTIONS.VISITOR_REJECTED,
          module: 'visitors',
          entityType: 'Visitor',
          entityId: visitor.id,
          description: 'Invitado rechazado',
          metadata: {
            previousStatus: visitor.status,
            newStatus: VisitorStatus.REJECTED,
            propertyLinkId: visitor.propertyLinkId,
          },
          context,
          manager,
        });
      }

      if (hasDataChanges) {
        await this.auditService.record({
          userId: actor.id,
          action: AUDIT_ACTIONS.VISITOR_UPDATED,
          module: 'visitors',
          entityType: 'Visitor',
          entityId: visitor.id,
          description: 'Invitado modificado',
          metadata: { fields: changedFields },
          context,
          manager,
        });
      }
    });

    return this.getByIdInternal(visitor.id);
  }

  async cancel(actor: AuthenticatedUser, id: number, context?: RequestContext): Promise<VisitorDto> {
    if (!this.isManager(actor) && !actor.permissions.includes('visitors.create')) {
      throw new ForbiddenException('No tienes permisos para cancelar invitados.');
    }

    const visitor = await this.findAccessibleVisitor(actor, id);
    if (!EDITABLE_STATUSES.includes(visitor.status)) {
      throw new BadRequestException(
        `No se puede cancelar un invitado en estado ${visitor.status}.`,
      );
    }

    await this.dataSource.transaction(async (manager) => {
      const result = await manager.update(
        Visitor,
        { id: visitor.id, status: In([VisitorStatus.PENDING, VisitorStatus.AUTHORIZED]) },
        { status: VisitorStatus.CANCELLED, cancelledAt: new Date() },
      );
      if (result.affected !== 1) {
        throw new ConflictException('El invitado cambió de estado. Intenta de nuevo.');
      }

      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.VISITOR_CANCELLED,
        module: 'visitors',
        entityType: 'Visitor',
        entityId: visitor.id,
        description: 'Invitado cancelado',
        metadata: {
          previousStatus: visitor.status,
          newStatus: VisitorStatus.CANCELLED,
          propertyLinkId: visitor.propertyLinkId,
        },
        context,
        manager,
      });
    });

    return this.getByIdInternal(visitor.id);
  }

  async validateQr(
    actor: AuthenticatedUser,
    dto: ValidateQrDto,
    context?: RequestContext,
  ): Promise<ValidateQrResult> {
    const normalizedCode = normalizeAuthorizationCode(dto.code);
    if (!normalizedCode) {
      throw new NotFoundException('Código de autorización no válido.');
    }

    const result = await this.dataSource.transaction(async (manager) => {
      const visitor = await manager.findOne(Visitor, {
        where: { authorizationCode: normalizedCode },
      });
      if (!visitor) {
        throw new NotFoundException('Código de autorización no válido.');
      }

      const now = new Date();

      if (visitor.status === VisitorStatus.AUTHORIZED) {
        if (String(visitor.visitDate).slice(0, 10) !== todayKey()) {
          throw new BadRequestException('El código QR no corresponde a la fecha de visita.');
        }
        const updated = await manager.update(
          Visitor,
          { id: visitor.id, status: VisitorStatus.AUTHORIZED },
          {
            status: VisitorStatus.CHECKED_IN,
            checkedInAt: now,
            validatedByUserId: actor.id,
          },
        );
        if (updated.affected !== 1) {
          throw new ConflictException('El invitado cambió de estado. Intenta de nuevo.');
        }

        await this.auditService.record({
          userId: actor.id,
          action: AUDIT_ACTIONS.VISITOR_CHECKED_IN,
          module: 'visitors',
          entityType: 'Visitor',
          entityId: visitor.id,
          description: 'Ingreso de invitado registrado con QR',
          metadata: {
            previousStatus: visitor.status,
            newStatus: VisitorStatus.CHECKED_IN,
            propertyLinkId: visitor.propertyLinkId,
          },
          context,
          manager,
        });

        return { action: 'CHECKED_IN' as const, visitorId: visitor.id };
      }

      if (visitor.status === VisitorStatus.CHECKED_IN) {
        const updated = await manager.update(
          Visitor,
          { id: visitor.id, status: VisitorStatus.CHECKED_IN },
          {
            status: VisitorStatus.CHECKED_OUT,
            checkedOutAt: now,
            validatedByUserId: actor.id,
          },
        );
        if (updated.affected !== 1) {
          throw new ConflictException('El invitado cambió de estado. Intenta de nuevo.');
        }

        await this.auditService.record({
          userId: actor.id,
          action: AUDIT_ACTIONS.VISITOR_CHECKED_OUT,
          module: 'visitors',
          entityType: 'Visitor',
          entityId: visitor.id,
          description: 'Salida de invitado registrada con QR',
          metadata: {
            previousStatus: visitor.status,
            newStatus: VisitorStatus.CHECKED_OUT,
            propertyLinkId: visitor.propertyLinkId,
          },
          context,
          manager,
        });

        return { action: 'CHECKED_OUT' as const, visitorId: visitor.id };
      }

      const messages: Partial<Record<VisitorStatus, string>> = {
        [VisitorStatus.PENDING]: 'El invitado aún no está autorizado.',
        [VisitorStatus.REJECTED]: 'El invitado fue rechazado.',
        [VisitorStatus.CANCELLED]: 'El invitado fue cancelado.',
        [VisitorStatus.CHECKED_OUT]: 'El código QR ya fue utilizado y el invitado ya salió.',
      };
      throw new BadRequestException(
        messages[visitor.status] ?? 'El invitado no puede ingresar con este código QR.',
      );
    });

    return {
      action: result.action,
      visitor: await this.getByIdInternal(result.visitorId),
    };
  }

  private isManager(actor: AuthenticatedUser): boolean {
    return actor.permissions.includes('visitors.manage');
  }

  private async resolvePropertyLinkForCreate(
    actor: AuthenticatedUser,
    dto: CreateVisitorDto,
  ): Promise<PropertyLink | null> {
    if (this.isManager(actor)) {
      if (dto.propertyLinkId !== undefined) {
        const link = await this.linksRepository.findOne({ where: { id: dto.propertyLinkId } });
        if (!link) {
          throw new NotFoundException('Vínculo de propiedad no encontrado.');
        }
        return link;
      }
      const propertyCode = dto.propertyCode?.trim();
      if (propertyCode) {
        const link = await this.linksRepository.findOne({
          where: { originalPropertyCode: propertyCode, status: PropertyLinkStatus.VERIFIED },
          order: { id: 'ASC' },
        });
        if (!link) {
          throw new BadRequestException('La propiedad indicada no tiene un vínculo verificado.');
        }
        return link;
      }
      return null;
    }

    if (dto.propertyLinkId !== undefined) {
      const link = await this.linksRepository.findOne({ where: { id: dto.propertyLinkId } });
      if (!link) {
        throw new NotFoundException('Vínculo de propiedad no encontrado.');
      }
      if (link.userId !== actor.id || link.status !== PropertyLinkStatus.VERIFIED) {
        throw new ForbiddenException('No tienes acceso a esta propiedad.');
      }
      return link;
    }

    const propertyCode = dto.propertyCode?.trim();
    const links = await this.linksRepository.find({
      where: {
        userId: actor.id,
        status: PropertyLinkStatus.VERIFIED,
        ...(propertyCode ? { originalPropertyCode: propertyCode } : {}),
      },
      order: { originalPropertyCode: 'ASC' },
    });

    if (links.length === 0) {
      if (propertyCode) {
        throw new ForbiddenException('No tienes acceso a esta propiedad.');
      }
      throw new BadRequestException(
        'No tienes una propiedad verificada para registrar invitados.',
      );
    }
    if (links.length > 1) {
      throw new BadRequestException(
        'Tienes varias propiedades verificadas. Indica propertyLinkId o propertyCode.',
      );
    }
    return links[0];
  }

  private async findAccessibleVisitor(actor: AuthenticatedUser, id: number): Promise<Visitor> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundException('Invitado no encontrado.');
    }

    const visitor = await this.visitorsRepository.findOne({
      where: { id },
      relations: { propertyLink: true },
    });
    if (!visitor) {
      throw new NotFoundException('Invitado no encontrado.');
    }

    if (!this.isManager(actor)) {
      const owns =
        visitor.registeredByUserId === actor.id || visitor.propertyLink?.userId === actor.id;
      if (!owns) {
        throw new NotFoundException('Invitado no encontrado.');
      }
    }

    return visitor;
  }

  private async getByIdInternal(id: number): Promise<VisitorDto> {
    const visitor = await this.visitorsRepository.findOne({
      where: { id },
      relations: { propertyLink: true },
    });
    if (!visitor) {
      throw new NotFoundException('Invitado no encontrado.');
    }
    return toVisitorDto(visitor);
  }

  private assertDateKey(value: string, field: string): string {
    const normalized = value.trim();
    if (!isValidDateKey(normalized)) {
      throw new BadRequestException(`${field} no es una fecha válida.`);
    }
    return normalized;
  }

  private parseDateTime(value: string, field: string): Date {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException(`${field} no es una fecha y hora válida.`);
    }
    return date;
  }

  private resolveSchedule(
    entryInput: string | undefined,
    exitInput: string | undefined,
    currentEntry: Date | null,
    currentExit: Date | null,
  ): { estimatedEntryAt: Date | null; estimatedExitAt: Date | null } {
    const estimatedEntryAt =
      entryInput !== undefined ? this.parseDateTime(entryInput, 'estimatedEntryAt') : currentEntry;
    const estimatedExitAt =
      exitInput !== undefined ? this.parseDateTime(exitInput, 'estimatedExitAt') : currentExit;

    if (
      estimatedEntryAt &&
      estimatedExitAt &&
      estimatedExitAt.getTime() < estimatedEntryAt.getTime()
    ) {
      throw new BadRequestException(
        'La hora de salida estimada no puede ser anterior a la de ingreso.',
      );
    }

    return { estimatedEntryAt, estimatedExitAt };
  }

  private normalizeOptionalText(value: string | undefined): string | null {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
  }
}
