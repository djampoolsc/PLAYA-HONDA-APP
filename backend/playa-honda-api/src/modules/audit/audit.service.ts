import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager } from 'typeorm';
import { Repository } from 'typeorm';

import {
  buildPaginationMeta,
  getPaginationParams,
  type PaginatedResult,
} from '../../common/utils/pagination.js';
import type { RequestContext } from '../../common/utils/request-context.js';
import { APP_CONNECTION } from '../../database/connection-names.js';
import { AuditLog } from '../../database/app/entities/audit-log.entity.js';
import type { AuditSortField, AuditLogsQueryDto } from './dto/audit-logs-query.dto.js';
import { toAuditLogDto } from './audit.mapper.js';
import type { AuditLogDto } from './audit.types.js';

const AUDIT_SORT_COLUMNS: Record<AuditSortField, string> = {
  createdAt: 'audit.createdAt',
  id: 'audit.id',
};

function escapeLikePattern(value: string): string {
  return value.replace(/[!%_]/g, '!$&');
}

export interface AuditEntry {
  userId?: number | null;
  action: string;
  module: string;
  entityType?: string | null;
  entityId?: number | null;
  description?: string | null;
  metadata?: Record<string, unknown> | null;
  context?: RequestContext;
  manager?: EntityManager;
}

/**
 * Guarda eventos de auditoría. Nunca debe recibir contraseñas, tokens ni
 * información sensible innecesaria en description o metadata.
 */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    @InjectRepository(AuditLog, APP_CONNECTION)
    private readonly auditRepository: Repository<AuditLog>,
  ) {}

  async list(query: AuditLogsQueryDto): Promise<PaginatedResult<AuditLogDto>> {
    const { page, limit, skip, take } = getPaginationParams(query);

    const qb = this.auditRepository
      .createQueryBuilder('audit')
      .leftJoinAndSelect('audit.user', 'user');

    const moduleFilter = query.module?.trim();
    if (moduleFilter) {
      qb.andWhere('audit.module = :module', { module: moduleFilter });
    }
    const actionFilter = query.action?.trim();
    if (actionFilter) {
      qb.andWhere('audit.action = :action', { action: actionFilter });
    }
    if (query.userId !== undefined) {
      qb.andWhere('audit.userId = :userId', { userId: query.userId });
    }
    const entityTypeFilter = query.entityType?.trim();
    if (entityTypeFilter) {
      qb.andWhere('audit.entityType = :entityType', { entityType: entityTypeFilter });
    }
    if (query.entityId !== undefined) {
      qb.andWhere('audit.entityId = :entityId', { entityId: query.entityId });
    }
    if (query.from) {
      qb.andWhere('audit.createdAt >= :from', { from: new Date(query.from) });
    }
    if (query.to) {
      qb.andWhere('audit.createdAt <= :to', { to: new Date(query.to) });
    }
    const search = query.search?.trim();
    if (search) {
      const term = `%${escapeLikePattern(search)}%`;
      qb.andWhere(
        "(audit.action LIKE :term ESCAPE '!' OR audit.description LIKE :term ESCAPE '!')",
        { term },
      );
    }

    const sortColumn = AUDIT_SORT_COLUMNS[query.sortBy ?? 'createdAt'] ?? 'audit.createdAt';
    qb.orderBy(sortColumn, query.order === 'asc' ? 'ASC' : 'DESC')
      .addOrderBy('audit.id', 'DESC')
      .skip(skip)
      .take(take);

    const [entries, total] = await qb.getManyAndCount();
    return {
      items: entries.map(toAuditLogDto),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async record(entry: AuditEntry): Promise<void> {
    try {
      const repository = entry.manager
        ? entry.manager.getRepository(AuditLog)
        : this.auditRepository;

      await repository.save(
        repository.create({
          userId: entry.userId ?? null,
          action: entry.action,
          module: entry.module,
          entityType: entry.entityType ?? null,
          entityId: entry.entityId ?? null,
          description: entry.description ?? null,
          metadata: entry.metadata ?? null,
          ipAddress: entry.context?.ipAddress ?? null,
          userAgent: entry.context?.userAgent ?? null,
          requestId: entry.context?.requestId ?? null,
        }),
      );
    } catch (error) {
      // La auditoría no debe tumbar la operación principal, pero el fallo queda en el log.
      this.logger.error('No se pudo guardar el registro de auditoría', {
        action: entry.action,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
}
