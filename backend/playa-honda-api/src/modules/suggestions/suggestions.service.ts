import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { AUDIT_ACTIONS } from '../../common/constants/audit-actions.constants.js';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
import {
  buildPaginationMeta,
  getPaginationParams,
  type PaginatedResult,
} from '../../common/utils/pagination.js';
import type { RequestContext } from '../../common/utils/request-context.js';
import { APP_CONNECTION } from '../../database/connection-names.js';
import { SuggestionStatus, UploadEntityType } from '../../database/app/entities/enums.js';
import { Suggestion } from '../../database/app/entities/suggestion.entity.js';
import { AuditService } from '../audit/audit.service.js';
import { CaseAttachmentsService } from '../cases/case-attachments.service.js';
import { CasePropertyResolver } from '../cases/case-property.service.js';
import type { CreateSuggestionDto } from './dto/create-suggestion.dto.js';
import type {
  SuggestionSortField,
  SuggestionsQueryDto,
} from './dto/suggestions-query.dto.js';
import type { UpdateSuggestionDto } from './dto/update-suggestion.dto.js';
import { toSuggestionDto } from './suggestions.mapper.js';
import type { SuggestionDto } from './suggestions.types.js';

const SUGGESTION_SORT_COLUMNS: Record<SuggestionSortField, string> = {
  createdAt: 'suggestion.createdAt',
  updatedAt: 'suggestion.updatedAt',
  status: 'suggestion.status',
  subject: 'suggestion.subject',
};

function escapeLikePattern(value: string): string {
  return value.replace(/[!%_]/g, '!$&');
}

@Injectable()
export class SuggestionsService {
  constructor(
    @InjectRepository(Suggestion, APP_CONNECTION)
    private readonly suggestionsRepository: Repository<Suggestion>,
    @InjectDataSource(APP_CONNECTION)
    private readonly dataSource: DataSource,
    private readonly caseProperty: CasePropertyResolver,
    private readonly caseAttachments: CaseAttachmentsService,
    private readonly auditService: AuditService,
  ) {}

  async list(
    actor: AuthenticatedUser,
    query: SuggestionsQueryDto,
  ): Promise<PaginatedResult<SuggestionDto>> {
    const { page, limit, skip, take } = getPaginationParams(query);
    const canManage = this.canManage(actor);

    const qb = this.suggestionsRepository
      .createQueryBuilder('suggestion')
      .leftJoinAndSelect('suggestion.user', 'user')
      .leftJoinAndSelect('suggestion.propertyLink', 'propertyLink')
      .leftJoinAndSelect('suggestion.respondedBy', 'respondedBy');

    if (!canManage) {
      qb.andWhere('suggestion.userId = :actorId', { actorId: actor.id });
    }
    if (query.status) {
      qb.andWhere('suggestion.status = :status', { status: query.status });
    }
    const category = query.category?.trim();
    if (category) {
      qb.andWhere('suggestion.category = :category', { category });
    }
    const search = query.search?.trim();
    if (search) {
      const term = `%${escapeLikePattern(search)}%`;
      qb.andWhere(
        "(suggestion.subject LIKE :term ESCAPE '!' OR suggestion.description LIKE :term ESCAPE '!')",
        { term },
      );
    }

    const sortColumn =
      SUGGESTION_SORT_COLUMNS[query.sortBy ?? 'createdAt'] ?? 'suggestion.createdAt';
    qb.orderBy(sortColumn, query.order === 'asc' ? 'ASC' : 'DESC')
      .addOrderBy('suggestion.id', 'DESC')
      .skip(skip)
      .take(take);

    const [suggestions, total] = await qb.getManyAndCount();
    const ids = suggestions.map((suggestion) => suggestion.id);
    const attachmentsMap = await this.caseAttachments.listForEntities(
      UploadEntityType.SUGGESTION,
      ids,
    );
    return {
      items: suggestions.map((suggestion) =>
        toSuggestionDto(suggestion, attachmentsMap.get(suggestion.id) ?? []),
      ),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async getById(actor: AuthenticatedUser, id: number): Promise<SuggestionDto> {
    const suggestion = await this.findAccessibleSuggestion(actor, id);
    return this.buildDetail(suggestion);
  }

  async create(
    actor: AuthenticatedUser,
    dto: CreateSuggestionDto,
    context?: RequestContext,
  ): Promise<SuggestionDto> {
    const link = await this.caseProperty.resolve(actor, dto, this.canManage(actor));
    const category = this.normalizeRequired(dto.category, 'category');
    const subject = this.normalizeRequired(dto.subject, 'subject');
    const description = this.normalizeRequired(dto.description, 'description');

    const suggestionId = await this.dataSource.transaction(async (manager) => {
      const created = manager.create(Suggestion, {
        userId: actor.id,
        propertyLinkId: link?.id ?? null,
        category,
        subject,
        description,
        status: SuggestionStatus.REGISTERED,
        adminResponse: null,
        respondedByUserId: null,
        respondedAt: null,
      });
      await manager.save(created);

      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.SUGGESTION_CREATED,
        module: 'suggestions',
        entityType: 'Suggestion',
        entityId: created.id,
        description: 'Recomendación registrada',
        metadata: { status: created.status, category, propertyLinkId: link?.id ?? null },
        context,
        manager,
      });

      return created.id;
    });

    return this.getByIdInternal(suggestionId);
  }

  async update(
    actor: AuthenticatedUser,
    id: number,
    dto: UpdateSuggestionDto,
    context?: RequestContext,
  ): Promise<SuggestionDto> {
    const suggestion = await this.findSuggestionOrFail(id);
    if (dto.status === undefined && dto.adminResponse === undefined) {
      throw new BadRequestException('No hay campos para actualizar.');
    }

    const patch: Partial<Suggestion> = {};
    let adminResponse: string | null = null;

    if (dto.adminResponse !== undefined) {
      if (dto.adminResponse === null) {
        patch.adminResponse = null;
        patch.respondedByUserId = null;
        patch.respondedAt = null;
      } else {
        adminResponse = this.normalizeRequired(dto.adminResponse, 'adminResponse');
        patch.adminResponse = adminResponse;
        patch.respondedByUserId = actor.id;
        patch.respondedAt = new Date();
        if (
          dto.status === undefined &&
          (suggestion.status === SuggestionStatus.REGISTERED ||
            suggestion.status === SuggestionStatus.UNDER_REVIEW)
        ) {
          patch.status = SuggestionStatus.RESPONDED;
        }
      }
    }
    if (dto.status !== undefined) {
      patch.status = dto.status;
    }

    const responded = adminResponse !== null;

    await this.dataSource.transaction(async (manager) => {
      await manager.update(Suggestion, suggestion.id, patch);
      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.SUGGESTION_UPDATED,
        module: 'suggestions',
        entityType: 'Suggestion',
        entityId: suggestion.id,
        description: 'Recomendación actualizada por gestión',
        metadata: {
          previousStatus: suggestion.status,
          newStatus: patch.status ?? suggestion.status,
        },
        context,
        manager,
      });
      if (responded) {
        await this.auditService.record({
          userId: actor.id,
          action: AUDIT_ACTIONS.SUGGESTION_RESPONDED,
          module: 'suggestions',
          entityType: 'Suggestion',
          entityId: suggestion.id,
          description: 'Respuesta administrativa registrada en la recomendación',
          metadata: { status: patch.status ?? suggestion.status },
          context,
          manager,
        });
      }
    });

    return this.getByIdInternal(suggestion.id);
  }

  async attachEvidence(
    actor: AuthenticatedUser,
    id: number,
    fileId: number,
    context?: RequestContext,
  ): Promise<SuggestionDto> {
    const canManage = this.canManage(actor);
    if (!canManage && !actor.permissions.includes('suggestions.create')) {
      throw new ForbiddenException('No tienes permisos para adjuntar evidencias.');
    }

    const suggestion = await this.findAccessibleSuggestion(actor, id);
    if (suggestion.status === SuggestionStatus.CLOSED) {
      throw new BadRequestException(
        'No se pueden adjuntar evidencias a una recomendación cerrada.',
      );
    }

    const attachments = await this.caseAttachments.addAttachment(
      UploadEntityType.SUGGESTION,
      suggestion.id,
      fileId,
      actor,
    );

    await this.auditService.record({
      userId: actor.id,
      action: AUDIT_ACTIONS.SUGGESTION_ATTACHMENT_ADDED,
      module: 'suggestions',
      entityType: 'Suggestion',
      entityId: suggestion.id,
      description: 'Evidencia adjuntada a una recomendación',
      metadata: { fileId, attachmentsCount: attachments.length },
      context,
    });

    return this.getByIdInternal(suggestion.id);
  }

  private canManage(actor: AuthenticatedUser): boolean {
    return actor.permissions.includes('suggestions.manage');
  }

  private async findSuggestionOrFail(id: number): Promise<Suggestion> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundException('Recomendación no encontrada.');
    }
    const suggestion = await this.suggestionsRepository.findOne({
      where: { id },
      relations: { user: true, propertyLink: true, respondedBy: true },
    });
    if (!suggestion) {
      throw new NotFoundException('Recomendación no encontrada.');
    }
    return suggestion;
  }

  private async findAccessibleSuggestion(
    actor: AuthenticatedUser,
    id: number,
  ): Promise<Suggestion> {
    const suggestion = await this.findSuggestionOrFail(id);
    if (!this.canManage(actor) && suggestion.userId !== actor.id) {
      throw new NotFoundException('Recomendación no encontrada.');
    }
    return suggestion;
  }

  private async buildDetail(suggestion: Suggestion): Promise<SuggestionDto> {
    const attachmentsMap = await this.caseAttachments.listForEntities(
      UploadEntityType.SUGGESTION,
      [suggestion.id],
    );
    return toSuggestionDto(suggestion, attachmentsMap.get(suggestion.id) ?? []);
  }

  private async getByIdInternal(id: number): Promise<SuggestionDto> {
    return this.buildDetail(await this.findSuggestionOrFail(id));
  }

  private normalizeRequired(value: string, field: string): string {
    const trimmed = value.trim();
    if (!trimmed) {
      throw new BadRequestException(`${field} no puede estar vacío.`);
    }
    return trimmed;
  }
}
