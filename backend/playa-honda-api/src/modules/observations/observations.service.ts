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
  ObservationStatus,
  UploadEntityType,
} from '../../database/app/entities/enums.js';
import { ObservationUpdate } from '../../database/app/entities/observation-update.entity.js';
import { Observation } from '../../database/app/entities/observation.entity.js';
import { AuditService } from '../audit/audit.service.js';
import { CaseAttachmentsService } from '../cases/case-attachments.service.js';
import { toBasicUserDto } from '../cases/cases.mappers.js';
import { CasePropertyResolver } from '../cases/case-property.service.js';
import type { CreateObservationDto } from './dto/create-observation.dto.js';
import type { CreateObservationUpdateDto } from './dto/create-observation-update.dto.js';
import type {
  ObservationSortField,
  ObservationsQueryDto,
} from './dto/observations-query.dto.js';
import type { UpdateObservationDto } from './dto/update-observation.dto.js';
import { toObservationDto } from './observations.mapper.js';
import type { ObservationDto, ObservationUpdateDto } from './observations.types.js';

const OBSERVATION_SORT_COLUMNS: Record<ObservationSortField, string> = {
  createdAt: 'observation.createdAt',
  updatedAt: 'observation.updatedAt',
  status: 'observation.status',
  location: 'observation.location',
};

function escapeLikePattern(value: string): string {
  return value.replace(/[!%_]/g, '!$&');
}

@Injectable()
export class ObservationsService {
  constructor(
    @InjectRepository(Observation, APP_CONNECTION)
    private readonly observationsRepository: Repository<Observation>,
    @InjectRepository(ObservationUpdate, APP_CONNECTION)
    private readonly updatesRepository: Repository<ObservationUpdate>,
    @InjectDataSource(APP_CONNECTION)
    private readonly dataSource: DataSource,
    private readonly caseProperty: CasePropertyResolver,
    private readonly caseAttachments: CaseAttachmentsService,
    private readonly auditService: AuditService,
  ) {}

  async list(
    actor: AuthenticatedUser,
    query: ObservationsQueryDto,
  ): Promise<PaginatedResult<ObservationDto>> {
    const { page, limit, skip, take } = getPaginationParams(query);
    const canManage = this.canManage(actor);

    const qb = this.observationsRepository
      .createQueryBuilder('observation')
      .leftJoinAndSelect('observation.user', 'user')
      .leftJoinAndSelect('observation.propertyLink', 'propertyLink');

    if (!canManage) {
      qb.andWhere('observation.userId = :actorId', { actorId: actor.id });
    }
    if (query.status) {
      qb.andWhere('observation.status = :status', { status: query.status });
    }
    const category = query.category?.trim();
    if (category) {
      qb.andWhere('observation.category = :category', { category });
    }
    const search = query.search?.trim();
    if (search) {
      const term = `%${escapeLikePattern(search)}%`;
      qb.andWhere(
        "(observation.description LIKE :term ESCAPE '!' OR observation.location LIKE :term ESCAPE '!')",
        { term },
      );
    }

    const sortColumn =
      OBSERVATION_SORT_COLUMNS[query.sortBy ?? 'createdAt'] ?? 'observation.createdAt';
    qb.orderBy(sortColumn, query.order === 'asc' ? 'ASC' : 'DESC')
      .addOrderBy('observation.id', 'DESC')
      .skip(skip)
      .take(take);

    const [observations, total] = await qb.getManyAndCount();
    const ids = observations.map((observation) => observation.id);
    const [updatesMap, attachmentsMap] = await Promise.all([
      this.loadUpdates(ids),
      this.caseAttachments.listForEntities(UploadEntityType.OBSERVATION, ids),
    ]);

    return {
      items: observations.map((observation) =>
        toObservationDto(
          observation,
          updatesMap.get(observation.id) ?? [],
          attachmentsMap.get(observation.id) ?? [],
        ),
      ),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async getById(actor: AuthenticatedUser, id: number): Promise<ObservationDto> {
    const observation = await this.findAccessibleObservation(actor, id);
    return this.buildDetail(observation);
  }

  async create(
    actor: AuthenticatedUser,
    dto: CreateObservationDto,
    context?: RequestContext,
  ): Promise<ObservationDto> {
    const link = await this.caseProperty.resolve(actor, dto, this.canManage(actor));
    const category = this.normalizeRequired(dto.category, 'category');
    const description = this.normalizeRequired(dto.description, 'description');
    const location = this.normalizeOptional(dto.location);

    const observationId = await this.dataSource.transaction(async (manager) => {
      const created = manager.create(Observation, {
        userId: actor.id,
        propertyLinkId: link?.id ?? null,
        category,
        description,
        location,
        status: ObservationStatus.REGISTERED,
      });
      await manager.save(created);

      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.OBSERVATION_CREATED,
        module: 'observations',
        entityType: 'Observation',
        entityId: created.id,
        description: 'Observación registrada',
        metadata: { status: created.status, category, propertyLinkId: link?.id ?? null },
        context,
        manager,
      });

      return created.id;
    });

    return this.getByIdInternal(observationId);
  }

  async update(
    actor: AuthenticatedUser,
    id: number,
    dto: UpdateObservationDto,
    context?: RequestContext,
  ): Promise<ObservationDto> {
    const observation = await this.findObservationOrFail(id);
    if (dto.status === undefined) {
      throw new BadRequestException('No hay campos para actualizar.');
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.update(Observation, observation.id, { status: dto.status });
      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.OBSERVATION_UPDATED,
        module: 'observations',
        entityType: 'Observation',
        entityId: observation.id,
        description: 'Observación actualizada por gestión',
        metadata: { previousStatus: observation.status, newStatus: dto.status },
        context,
        manager,
      });
    });

    return this.getByIdInternal(observation.id);
  }

  async addUpdate(
    actor: AuthenticatedUser,
    id: number,
    dto: CreateObservationUpdateDto,
    context?: RequestContext,
  ): Promise<ObservationDto> {
    const observation = await this.findObservationOrFail(id);
    const message = this.normalizeRequired(dto.message, 'message');

    await this.dataSource.transaction(async (manager) => {
      const updateRepo = manager.getRepository(ObservationUpdate);
      const entry = updateRepo.create({
        observationId: observation.id,
        authorUserId: actor.id,
        status: dto.status ?? null,
        message,
      });
      await updateRepo.save(entry);

      if (dto.status !== undefined) {
        await manager.update(Observation, observation.id, { status: dto.status });
      }

      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.OBSERVATION_UPDATE_ADDED,
        module: 'observations',
        entityType: 'Observation',
        entityId: observation.id,
        description: 'Seguimiento de observación registrado',
        metadata: {
          status: dto.status ?? null,
          previousStatus: observation.status,
        },
        context,
        manager,
      });
    });

    return this.getByIdInternal(observation.id);
  }

  async attachEvidence(
    actor: AuthenticatedUser,
    id: number,
    fileId: number,
    context?: RequestContext,
  ): Promise<ObservationDto> {
    const canManage = this.canManage(actor);
    if (!canManage && !actor.permissions.includes('observations.create')) {
      throw new ForbiddenException('No tienes permisos para adjuntar evidencias.');
    }

    const observation = await this.findAccessibleObservation(actor, id);
    if (observation.status === ObservationStatus.CLOSED) {
      throw new BadRequestException(
        'No se pueden adjuntar evidencias a una observación cerrada.',
      );
    }

    const attachments = await this.caseAttachments.addAttachment(
      UploadEntityType.OBSERVATION,
      observation.id,
      fileId,
      actor,
    );

    await this.auditService.record({
      userId: actor.id,
      action: AUDIT_ACTIONS.OBSERVATION_ATTACHMENT_ADDED,
      module: 'observations',
      entityType: 'Observation',
      entityId: observation.id,
      description: 'Evidencia adjuntada a una observación',
      metadata: { fileId, attachmentsCount: attachments.length },
      context,
    });

    return this.getByIdInternal(observation.id);
  }

  private canManage(actor: AuthenticatedUser): boolean {
    return actor.permissions.includes('observations.manage');
  }

  private async findObservationOrFail(id: number): Promise<Observation> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundException('Observación no encontrada.');
    }
    const observation = await this.observationsRepository.findOne({
      where: { id },
      relations: { user: true, propertyLink: true },
    });
    if (!observation) {
      throw new NotFoundException('Observación no encontrada.');
    }
    return observation;
  }

  private async findAccessibleObservation(
    actor: AuthenticatedUser,
    id: number,
  ): Promise<Observation> {
    const observation = await this.findObservationOrFail(id);
    if (!this.canManage(actor) && observation.userId !== actor.id) {
      throw new NotFoundException('Observación no encontrada.');
    }
    return observation;
  }

  private async loadUpdates(
    ids: readonly number[],
  ): Promise<Map<number, ObservationUpdateDto[]>> {
    const map = new Map<number, ObservationUpdateDto[]>();
    const uniqueIds = [...new Set(ids.filter((id) => Number.isInteger(id) && id > 0))];
    if (uniqueIds.length === 0) {
      return map;
    }

    const updates = await this.updatesRepository.find({
      where: { observationId: In(uniqueIds) },
      relations: { author: true },
      order: { createdAt: 'ASC', id: 'ASC' },
    });

    for (const update of updates) {
      const list = map.get(update.observationId) ?? [];
      list.push({
        id: update.id,
        authorUserId: update.authorUserId,
        author: toBasicUserDto(update.author),
        status: update.status,
        message: update.message,
        createdAt: update.createdAt,
      });
      map.set(update.observationId, list);
    }
    return map;
  }

  private async buildDetail(observation: Observation): Promise<ObservationDto> {
    const [updatesMap, attachmentsMap] = await Promise.all([
      this.loadUpdates([observation.id]),
      this.caseAttachments.listForEntities(UploadEntityType.OBSERVATION, [observation.id]),
    ]);
    return toObservationDto(
      observation,
      updatesMap.get(observation.id) ?? [],
      attachmentsMap.get(observation.id) ?? [],
    );
  }

  private async getByIdInternal(id: number): Promise<ObservationDto> {
    return this.buildDetail(await this.findObservationOrFail(id));
  }

  private normalizeRequired(value: string, field: string): string {
    const trimmed = value.trim();
    if (!trimmed) {
      throw new BadRequestException(`${field} no puede estar vacío.`);
    }
    return trimmed;
  }

  private normalizeOptional(value: string | undefined): string | null {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
  }
}
