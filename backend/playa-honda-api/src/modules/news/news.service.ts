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
import { NewsStatus } from '../../database/app/entities/enums.js';
import { News } from '../../database/app/entities/news.entity.js';
import { AuditService } from '../audit/audit.service.js';
import type { CreateNewsDto } from './dto/create-news.dto.js';
import type { NewsQueryDto, NewsSortField } from './dto/news-query.dto.js';
import type { UpdateNewsDto } from './dto/update-news.dto.js';
import { hasUnsafeHtml } from './news-content.util.js';
import { toNewsDto } from './news.mapper.js';
import type { NewsDto } from './news.types.js';

const NEWS_SORT_COLUMNS: Record<NewsSortField, string> = {
  publishedAt: 'news.publishedAt',
  createdAt: 'news.createdAt',
  title: 'news.title',
};

const UPDATE_FIELDS = [
  'title',
  'summary',
  'content',
  'imageUrl',
  'category',
  'status',
  'isFeatured',
] as const;

const CONTENT_FIELDS = [
  'title',
  'summary',
  'content',
  'imageUrl',
  'category',
  'isFeatured',
] as const;

function escapeLikePattern(value: string): string {
  return value.replace(/[!%_]/g, '!$&');
}

@Injectable()
export class NewsService {
  constructor(
    @InjectRepository(News, APP_CONNECTION)
    private readonly newsRepository: Repository<News>,
    @InjectDataSource(APP_CONNECTION)
    private readonly dataSource: DataSource,
    private readonly auditService: AuditService,
  ) {}

  async list(actor: AuthenticatedUser, query: NewsQueryDto): Promise<PaginatedResult<NewsDto>> {
    const { page, limit, skip, take } = getPaginationParams(query);
    const canManage = this.canManage(actor);

    if (!canManage && query.status && query.status !== NewsStatus.PUBLISHED) {
      throw new ForbiddenException('No tienes acceso a noticias en ese estado.');
    }

    const qb = this.newsRepository
      .createQueryBuilder('news')
      .leftJoinAndSelect('news.author', 'author');

    if (canManage) {
      if (query.status) {
        qb.andWhere('news.status = :status', { status: query.status });
      }
    } else {
      qb.andWhere('news.status = :publishedStatus', { publishedStatus: NewsStatus.PUBLISHED });
    }

    if (query.category) {
      qb.andWhere('news.category = :category', { category: query.category });
    }
    if (query.featured !== undefined) {
      qb.andWhere('news.isFeatured = :featured', { featured: query.featured });
    }

    const search = query.search?.trim();
    if (search) {
      const term = `%${escapeLikePattern(search)}%`;
      qb.andWhere("(news.title LIKE :term ESCAPE '!' OR news.summary LIKE :term ESCAPE '!')", {
        term,
      });
    }

    const sortColumn = NEWS_SORT_COLUMNS[query.sortBy ?? 'publishedAt'] ?? 'news.publishedAt';
    qb.orderBy(sortColumn, query.order === 'asc' ? 'ASC' : 'DESC')
      .addOrderBy('news.createdAt', 'DESC')
      .addOrderBy('news.id', 'DESC')
      .skip(skip)
      .take(take);

    const [news, total] = await qb.getManyAndCount();
    return {
      items: news.map(toNewsDto),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async getById(actor: AuthenticatedUser, id: number): Promise<NewsDto> {
    const news = await this.findNewsById(id);
    if (!this.canManage(actor) && news.status !== NewsStatus.PUBLISHED) {
      throw new NotFoundException('Noticia no encontrada.');
    }
    return toNewsDto(news);
  }

  async create(
    actor: AuthenticatedUser,
    dto: CreateNewsDto,
    context?: RequestContext,
  ): Promise<NewsDto> {
    const title = this.normalizeRequiredText(dto.title, 'title');
    const summary = this.normalizeRequiredText(dto.summary, 'summary');
    const content = this.normalizeContent(dto.content);
    const imageUrl = this.normalizeImageUrl(dto.imageUrl) ?? null;
    const status = dto.status ?? NewsStatus.DRAFT;
    const isFeatured = dto.isFeatured ?? false;
    const publishedAt = status === NewsStatus.PUBLISHED ? new Date() : null;

    const newsId = await this.dataSource.transaction(async (manager) => {
      const created = manager.create(News, {
        title,
        summary,
        content,
        imageUrl,
        category: dto.category,
        authorUserId: actor.id,
        status,
        isFeatured,
        publishedAt,
      });
      await manager.save(created);

      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.NEWS_CREATED,
        module: 'news',
        entityType: 'News',
        entityId: created.id,
        description: 'Noticia creada',
        metadata: { status, category: dto.category, isFeatured },
        context,
        manager,
      });

      if (status === NewsStatus.PUBLISHED) {
        await this.auditService.record({
          userId: actor.id,
          action: AUDIT_ACTIONS.NEWS_PUBLISHED,
          module: 'news',
          entityType: 'News',
          entityId: created.id,
          description: 'Noticia publicada',
          metadata: { previousStatus: null, newStatus: NewsStatus.PUBLISHED },
          context,
          manager,
        });
      }

      return created.id;
    });

    return this.getByIdInternal(newsId);
  }

  async update(
    actor: AuthenticatedUser,
    id: number,
    dto: UpdateNewsDto,
    context?: RequestContext,
  ): Promise<NewsDto> {
    const news = await this.findNewsById(id);
    const changedFields = UPDATE_FIELDS.filter((field) => dto[field] !== undefined);
    if (changedFields.length === 0) {
      throw new BadRequestException('No hay campos para actualizar.');
    }

    const patch: Partial<News> = {};

    if (dto.title !== undefined) {
      patch.title = this.normalizeRequiredText(dto.title, 'title');
    }
    if (dto.summary !== undefined) {
      patch.summary = this.normalizeRequiredText(dto.summary, 'summary');
    }
    if (dto.content !== undefined) {
      patch.content = this.normalizeContent(dto.content);
    }
    if (dto.imageUrl !== undefined) {
      patch.imageUrl = this.normalizeImageUrl(dto.imageUrl) ?? null;
    }
    if (dto.category !== undefined) {
      patch.category = dto.category;
    }
    if (dto.isFeatured !== undefined) {
      patch.isFeatured = dto.isFeatured;
    }
    if (dto.status !== undefined) {
      patch.status = dto.status;
      if (dto.status !== news.status) {
        if (dto.status === NewsStatus.PUBLISHED) {
          patch.publishedAt = new Date();
        } else if (dto.status === NewsStatus.DRAFT) {
          patch.publishedAt = null;
        }
      }
    }

    const contentFieldsChanged = CONTENT_FIELDS.some((field) => dto[field] !== undefined);
    const published = dto.status === NewsStatus.PUBLISHED && news.status !== NewsStatus.PUBLISHED;
    const unpublished =
      news.status === NewsStatus.PUBLISHED &&
      dto.status !== undefined &&
      dto.status !== NewsStatus.PUBLISHED;

    await this.dataSource.transaction(async (manager) => {
      await manager.update(News, news.id, patch);

      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.NEWS_UPDATED,
        module: 'news',
        entityType: 'News',
        entityId: news.id,
        description: 'Noticia actualizada',
        metadata: { fields: changedFields },
        context,
        manager,
      });

      if (published) {
        await this.auditService.record({
          userId: actor.id,
          action: AUDIT_ACTIONS.NEWS_PUBLISHED,
          module: 'news',
          entityType: 'News',
          entityId: news.id,
          description: 'Noticia publicada',
          metadata: { previousStatus: news.status, newStatus: NewsStatus.PUBLISHED },
          context,
          manager,
        });
      } else if (unpublished) {
        await this.auditService.record({
          userId: actor.id,
          action: AUDIT_ACTIONS.NEWS_UNPUBLISHED,
          module: 'news',
          entityType: 'News',
          entityId: news.id,
          description: 'Noticia despublicada',
          metadata: {
            previousStatus: news.status,
            newStatus: dto.status ?? news.status,
            contentFieldsChanged,
          },
          context,
          manager,
        });
      }
    });

    return this.getByIdInternal(news.id);
  }

  /** Baja lógica: nunca se elimina la fila físicamente desde la API. */
  async deactivate(
    actor: AuthenticatedUser,
    id: number,
    context?: RequestContext,
  ): Promise<NewsDto> {
    const news = await this.findNewsById(id);
    if (news.status === NewsStatus.INACTIVE) {
      return toNewsDto(news);
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.update(News, news.id, { status: NewsStatus.INACTIVE });
      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.NEWS_DEACTIVATED,
        module: 'news',
        entityType: 'News',
        entityId: news.id,
        description: 'Noticia desactivada (baja lógica)',
        metadata: { previousStatus: news.status, newStatus: NewsStatus.INACTIVE },
        context,
        manager,
      });
    });

    return this.getByIdInternal(news.id);
  }

  private canManage(actor: AuthenticatedUser): boolean {
    return actor.permissions.includes('news.manage');
  }

  private async findNewsById(id: number): Promise<News> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundException('Noticia no encontrada.');
    }
    const news = await this.newsRepository.findOne({
      where: { id },
      relations: { author: true },
    });
    if (!news) {
      throw new NotFoundException('Noticia no encontrada.');
    }
    return news;
  }

  private async getByIdInternal(id: number): Promise<NewsDto> {
    const news = await this.findNewsById(id);
    return toNewsDto(news);
  }

  private normalizeRequiredText(value: string, field: string): string {
    const trimmed = value.trim();
    if (!trimmed) {
      throw new BadRequestException(`${field} no puede estar vacío.`);
    }
    return trimmed;
  }

  private normalizeContent(value: string): string {
    if (hasUnsafeHtml(value)) {
      throw new BadRequestException('El contenido contiene HTML no permitido.');
    }
    const trimmed = value.trim();
    if (!trimmed) {
      throw new BadRequestException('content no puede estar vacío.');
    }
    return trimmed;
  }

  private normalizeImageUrl(value: string | null | undefined): string | null | undefined {
    if (value === undefined) {
      return undefined;
    }
    if (value === null) {
      return null;
    }
    const trimmed = value.trim();
    if (!trimmed) {
      return null;
    }
    if (trimmed.startsWith('/')) {
      if (trimmed.startsWith('//')) {
        throw new BadRequestException('imageUrl no es una URL válida.');
      }
      return trimmed;
    }

    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      throw new BadRequestException('imageUrl debe ser una URL http/https válida.');
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new BadRequestException('imageUrl debe ser una URL http/https válida.');
    }
    return trimmed;
  }
}
