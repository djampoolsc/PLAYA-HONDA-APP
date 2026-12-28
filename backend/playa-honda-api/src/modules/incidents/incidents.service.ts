import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';

import { AUDIT_ACTIONS } from '../../common/constants/audit-actions.constants.js';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
import {
  buildPaginationMeta,
  getPaginationParams,
  type PaginatedResult,
} from '../../common/utils/pagination.js';
import type { RequestContext } from '../../common/utils/request-context.js';
import { APP_CONNECTION } from '../../database/connection-names.js';
import {
  IncidentPriority,
  IncidentStatus,
  UploadEntityType,
} from '../../database/app/entities/enums.js';
import { IncidentUpdate } from '../../database/app/entities/incident-update.entity.js';
import { Incident } from '../../database/app/entities/incident.entity.js';
import { User } from '../../database/app/entities/user.entity.js';
import { AuditService } from '../audit/audit.service.js';
import { CaseAttachmentsService } from '../cases/case-attachments.service.js';
import { toBasicUserDto } from '../cases/cases.mappers.js';
import { CasePropertyResolver } from '../cases/case-property.service.js';
import type { IncidentsQueryDto, IncidentSortField } from './dto/incidents-query.dto.js';
import type { CreateIncidentDto } from './dto/create-incident.dto.js';
import type { CreateIncidentUpdateDto } from './dto/create-incident-update.dto.js';
import type { UpdateIncidentStatusDto } from './dto/update-incident-status.dto.js';
import { toIncidentDto } from './incidents.mapper.js';
import type { IncidentDto, IncidentUpdateDto } from './incidents.types.js';

const INCIDENT_SORT_COLUMNS: Record<IncidentSortField, string> = {
  createdAt: 'incident.createdAt',
  updatedAt: 'incident.updatedAt',
  status: 'incident.status',
  priority: 'incident.priority',
  occurredAt: 'incident.occurredAt',
  title: 'incident.title',
};

const CLOSING_STATUSES: readonly IncidentStatus[] = [
  IncidentStatus.RESOLVED,
  IncidentStatus.CLOSED,
];

function escapeLikePattern(value: string): string {
  return value.replace(/[!%_]/g, '!$&');
}

@Injectable()
export class IncidentsService {
  constructor(
    @InjectRepository(Incident, APP_CONNECTION)
    private readonly incidentsRepository: Repository<Incident>,
    @InjectRepository(IncidentUpdate, APP_CONNECTION)
    private readonly updatesRepository: Repository<IncidentUpdate>,
    @InjectRepository(User, APP_CONNECTION)
    private readonly usersRepository: Repository<User>,
    @InjectDataSource(APP_CONNECTION)
    private readonly dataSource: DataSource,
    private readonly caseProperty: CasePropertyResolver,
    private readonly caseAttachments: CaseAttachmentsService,
    private readonly auditService: AuditService,
  ) {}

  async list(
    actor: AuthenticatedUser,
    query: IncidentsQueryDto,
  ): Promise<PaginatedResult<IncidentDto>> {
    const { page, limit, skip, take } = getPaginationParams(query);
    const canManage = this.canManage(actor);

    const qb = this.incidentsRepository
      .createQueryBuilder('incident')
      .leftJoinAndSelect('incident.reportedBy', 'reportedBy')
      .leftJoinAndSelect('incident.propertyLink', 'propertyLink')
      .leftJoinAndSelect('incident.assignedTo', 'assignedTo');

    if (!canManage) {
      qb.andWhere('incident.reportedByUserId = :actorId', { actorId: actor.id });
    }
    if (query.status) {
      qb.andWhere('incident.status = :status', { status: query.status });
    }
    if (query.priority) {
      qb.andWhere('incident.priority = :priority', { priority: query.priority });
    }
    const type = query.type?.trim();
    if (type) {
      qb.andWhere('incident.type = :type', { type });
    }
    const search = query.search?.trim();
    if (search) {
      const term = `%${escapeLikePattern(search)}%`;
      qb.andWhere(
        "(incident.title LIKE :term ESCAPE '!' OR incident.description LIKE :term ESCAPE '!' OR incident.location LIKE :term ESCAPE '!')",
        { term },
      );
    }

    const sortColumn =
      INCIDENT_SORT_COLUMNS[query.sortBy ?? 'createdAt'] ?? 'incident.createdAt';
    qb.orderBy(sortColumn, query.order === 'asc' ? 'ASC' : 'DESC')
      .addOrderBy('incident.id', 'DESC')
      .skip(skip)
      .take(take);

    const [incidents, total] = await qb.getManyAndCount();
    const ids = incidents.map((incident) => incident.id);
    const [updatesMap, attachmentsMap] = await Promise.all([
      this.loadUpdates(ids),
      this.caseAttachments.listForEntities(UploadEntityType.INCIDENT, ids),
    ]);

    return {
      items: incidents.map((incident) =>
        toIncidentDto(
          incident,
          updatesMap.get(incident.id) ?? [],
          attachmentsMap.get(incident.id) ?? [],
        ),
      ),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async getById(actor: AuthenticatedUser, id: number): Promise<IncidentDto> {
    const incident = await this.findAccessibleIncident(actor, id);
    return this.buildDetail(incident);
  }

  async create(
    actor: AuthenticatedUser,
    dto: CreateIncidentDto,
    context?: RequestContext,
  ): Promise<IncidentDto> {
    const link = await this.caseProperty.resolve(actor, dto, this.canManage(actor));
    const type = this.normalizeRequired(dto.type, 'type');
    const title = this.normalizeRequired(dto.title, 'title');
    const description = this.normalizeRequired(dto.description, 'description');
    const location = this.normalizeOptional(dto.location);

    const occurredAt = new Date(dto.occurredAt);
    if (Number.isNaN(occurredAt.getTime())) {
      throw new BadRequestException('occurredAt no es una fecha válida.');
    }
    if (occurredAt.getTime() > Date.now() + 5 * 60 * 1000) {
      throw new BadRequestException('occurredAt no puede ser una fecha futura.');
    }
    const priority = dto.priority ?? IncidentPriority.MEDIUM;

    const incidentId = await this.dataSource.transaction(async (manager) => {
      const created = manager.create(Incident, {
        reportedByUserId: actor.id,
        propertyLinkId: link?.id ?? null,
        type,
        title,
        description,
        location,
        occurredAt,
        priority,
        status: IncidentStatus.REGISTERED,
        assignedToUserId: null,
        resolvedAt: null,
      });
      await manager.save(created);

      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.INCIDENT_CREATED,
        module: 'incidents',
        entityType: 'Incident',
        entityId: created.id,
        description: 'Incidencia reportada',
        metadata: {
          status: created.status,
          priority,
          type,
          propertyLinkId: link?.id ?? null,
        },
        context,
        manager,
      });

      return created.id;
    });

    return this.getByIdInternal(incidentId);
  }

  async updateStatus(
    actor: AuthenticatedUser,
    id: number,
    dto: UpdateIncidentStatusDto,
    context?: RequestContext,
  ): Promise<IncidentDto> {
    const incident = await this.findIncidentOrFail(id);
    const fields = ['status', 'assignedToUserId', 'message'] as const;
    const changedFields = fields.filter((field) => dto[field] !== undefined);

    const patch: Partial<Incident> = {
      status: dto.status,
      resolvedAt: this.resolveResolvedAt(incident.resolvedAt, dto.status),
    };

    if (dto.assignedToUserId !== undefined) {
      if (dto.assignedToUserId === null) {
        patch.assignedToUserId = null;
      } else {
        const responsible = await this.usersRepository.findOne({
          where: { id: dto.assignedToUserId },
        });
        if (!responsible) {
          throw new NotFoundException('Responsable no encontrado.');
        }
        patch.assignedToUserId = responsible.id;
      }
    }

    const message =
      dto.message !== undefined
        ? this.normalizeRequired(dto.message, 'message')
        : `Estado actualizado a ${dto.status}.`;

    await this.dataSource.transaction(async (manager) => {
      await manager.update(Incident, incident.id, patch);

      const updateRepo = manager.getRepository(IncidentUpdate);
      const entry = updateRepo.create({
        incidentId: incident.id,
        authorUserId: actor.id,
        status: dto.status,
        message,
      });
      await updateRepo.save(entry);

      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.INCIDENT_STATUS_UPDATED,
        module: 'incidents',
        entityType: 'Incident',
        entityId: incident.id,
        description: 'Estado de incidencia actualizado',
        metadata: {
          fields: changedFields,
          previousStatus: incident.status,
          newStatus: dto.status,
        },
        context,
        manager,
      });

      if (dto.assignedToUserId !== undefined) {
        await this.auditService.record({
          userId: actor.id,
          action: AUDIT_ACTIONS.INCIDENT_ASSIGNED,
          module: 'incidents',
          entityType: 'Incident',
          entityId: incident.id,
          description: 'Responsable de incidencia actualizado',
          metadata: {
            previousAssignedToUserId: incident.assignedToUserId,
            assignedToUserId: patch.assignedToUserId ?? null,
          },
          context,
          manager,
        });
      }
    });

    return this.getByIdInternal(incident.id);
  }

  async addUpdate(
    actor: AuthenticatedUser,
    id: number,
    dto: CreateIncidentUpdateDto,
    context?: RequestContext,
  ): Promise<IncidentDto> {
    const incident = await this.findIncidentOrFail(id);
    const message = this.normalizeRequired(dto.message, 'message');

    await this.dataSource.transaction(async (manager) => {
      const updateRepo = manager.getRepository(IncidentUpdate);
      const entry = updateRepo.create({
        incidentId: incident.id,
        authorUserId: actor.id,
        status: dto.status ?? null,
        message,
      });
      await updateRepo.save(entry);

      if (dto.status !== undefined) {
        await manager.update(Incident, incident.id, {
          status: dto.status,
          resolvedAt: this.resolveResolvedAt(incident.resolvedAt, dto.status),
        });
      }

      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.INCIDENT_UPDATE_ADDED,
        module: 'incidents',
        entityType: 'Incident',
        entityId: incident.id,
        description: 'Seguimiento de incidencia registrado',
        metadata: {
          status: dto.status ?? null,
          previousStatus: incident.status,
        },
        context,
        manager,
      });

      if (dto.status !== undefined) {
        await this.auditService.record({
          userId: actor.id,
          action: AUDIT_ACTIONS.INCIDENT_STATUS_UPDATED,
          module: 'incidents',
          entityType: 'Incident',
          entityId: incident.id,
          description: 'Estado de incidencia actualizado desde seguimiento',
          metadata: {
            previousStatus: incident.status,
            newStatus: dto.status,
          },
          context,
          manager,
        });
      }
    });

    return this.getByIdInternal(incident.id);
  }

  async attachEvidence(
    actor: AuthenticatedUser,
    id: number,
    fileId: number,
    context?: RequestContext,
  ): Promise<IncidentDto> {
    const canManage = this.canManage(actor);
    if (!canManage && !actor.permissions.includes('incidents.create')) {
      throw new ForbiddenException('No tienes permisos para adjuntar evidencias.');
    }

    const incident = await this.findAccessibleIncident(actor, id);
    if (incident.status === IncidentStatus.CLOSED) {
      throw new BadRequestException('No se pueden adjuntar evidencias a una incidencia cerrada.');
    }

    const attachments = await this.caseAttachments.addAttachment(
      UploadEntityType.INCIDENT,
      incident.id,
      fileId,
      actor,
    );

    await this.auditService.record({
      userId: actor.id,
      action: AUDIT_ACTIONS.INCIDENT_ATTACHMENT_ADDED,
      module: 'incidents',
      entityType: 'Incident',
      entityId: incident.id,
      description: 'Evidencia adjuntada a una incidencia',
      metadata: { fileId, attachmentsCount: attachments.length },
      context,
    });

    return this.getByIdInternal(incident.id);
  }

  private resolveResolvedAt(
    current: Date | null,
    status: IncidentStatus,
  ): Date | null {
    if (!CLOSING_STATUSES.includes(status)) {
      return null;
    }
    return current ?? new Date();
  }

  private canManage(actor: AuthenticatedUser): boolean {
    return actor.permissions.includes('incidents.manage');
  }

  private async findIncidentOrFail(id: number): Promise<Incident> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundException('Incidencia no encontrada.');
    }
    const incident = await this.incidentsRepository.findOne({
      where: { id },
      relations: { reportedBy: true, propertyLink: true, assignedTo: true },
    });
    if (!incident) {
      throw new NotFoundException('Incidencia no encontrada.');
    }
    return incident;
  }

  private async findAccessibleIncident(
    actor: AuthenticatedUser,
    id: number,
  ): Promise<Incident> {
    const incident = await this.findIncidentOrFail(id);
    if (!this.canManage(actor) && incident.reportedByUserId !== actor.id) {
      throw new NotFoundException('Incidencia no encontrada.');
    }
    return incident;
  }

  private async loadUpdates(ids: readonly number[]): Promise<Map<number, IncidentUpdateDto[]>> {
    const map = new Map<number, IncidentUpdateDto[]>();
    const uniqueIds = [...new Set(ids.filter((id) => Number.isInteger(id) && id > 0))];
    if (uniqueIds.length === 0) {
      return map;
    }

    const updates = await this.updatesRepository.find({
      where: { incidentId: In(uniqueIds) },
      relations: { author: true },
      order: { createdAt: 'ASC', id: 'ASC' },
    });

    for (const update of updates) {
      const list = map.get(update.incidentId) ?? [];
      list.push({
        id: update.id,
        authorUserId: update.authorUserId,
        author: toBasicUserDto(update.author),
        status: update.status,
        message: update.message,
        createdAt: update.createdAt,
      });
      map.set(update.incidentId, list);
    }
    return map;
  }

  private async buildDetail(incident: Incident): Promise<IncidentDto> {
    const [updatesMap, attachmentsMap] = await Promise.all([
      this.loadUpdates([incident.id]),
      this.caseAttachments.listForEntities(UploadEntityType.INCIDENT, [incident.id]),
    ]);
    return toIncidentDto(
      incident,
      updatesMap.get(incident.id) ?? [],
      attachmentsMap.get(incident.id) ?? [],
    );
  }

  private async getByIdInternal(id: number): Promise<IncidentDto> {
    return this.buildDetail(await this.findIncidentOrFail(id));
  }

  private normalizeRequired(value: string, field: string): string {
    const trimmed = value.trim();
    if (!trimmed) {
      throw new BadRequestException(`${field} no puede estar vacío.`);
    }
    return trimmed;
  }

  private normalizeOptional(value: string | null | undefined): string | null {
    if (value === undefined || value === null) {
      return null;
    }
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
  }
}
