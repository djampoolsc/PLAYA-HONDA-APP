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
  ComplaintStatus,
  UploadEntityType,
} from '../../database/app/entities/enums.js';
import { ComplaintUpdate } from '../../database/app/entities/complaint-update.entity.js';
import { Complaint } from '../../database/app/entities/complaint.entity.js';
import { User } from '../../database/app/entities/user.entity.js';
import { AuditService } from '../audit/audit.service.js';
import { CaseAttachmentsService } from '../cases/case-attachments.service.js';
import { toBasicUserDto } from '../cases/cases.mappers.js';
import { CasePropertyResolver } from '../cases/case-property.service.js';
import type { ComplaintUpdateDto } from './complaints.types.js';
import { toComplaintDto } from './complaints.mapper.js';
import type { ComplaintDto } from './complaints.types.js';
import type { ComplaintsQueryDto, ComplaintSortField } from './dto/complaints-query.dto.js';
import type { CreateComplaintDto } from './dto/create-complaint.dto.js';
import type { CreateComplaintUpdateDto } from './dto/create-complaint-update.dto.js';
import type { UpdateComplaintDto } from './dto/update-complaint.dto.js';

const COMPLAINT_SORT_COLUMNS: Record<ComplaintSortField, string> = {
  createdAt: 'complaint.createdAt',
  updatedAt: 'complaint.updatedAt',
  status: 'complaint.status',
  subject: 'complaint.subject',
};

function escapeLikePattern(value: string): string {
  return value.replace(/[!%_]/g, '!$&');
}

@Injectable()
export class ComplaintsService {
  constructor(
    @InjectRepository(Complaint, APP_CONNECTION)
    private readonly complaintsRepository: Repository<Complaint>,
    @InjectRepository(ComplaintUpdate, APP_CONNECTION)
    private readonly updatesRepository: Repository<ComplaintUpdate>,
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
    query: ComplaintsQueryDto,
  ): Promise<PaginatedResult<ComplaintDto>> {
    const { page, limit, skip, take } = getPaginationParams(query);
    const canManage = this.canManage(actor);

    const qb = this.complaintsRepository
      .createQueryBuilder('complaint')
      .leftJoinAndSelect('complaint.user', 'user')
      .leftJoinAndSelect('complaint.propertyLink', 'propertyLink')
      .leftJoinAndSelect('complaint.assignedTo', 'assignedTo')
      .leftJoinAndSelect('complaint.respondedBy', 'respondedBy');

    if (!canManage) {
      qb.andWhere('complaint.userId = :actorId', { actorId: actor.id });
    }
    if (query.status) {
      qb.andWhere('complaint.status = :status', { status: query.status });
    }
    const category = query.category?.trim();
    if (category) {
      qb.andWhere('complaint.category = :category', { category });
    }
    const search = query.search?.trim();
    if (search) {
      const term = `%${escapeLikePattern(search)}%`;
      qb.andWhere(
        "(complaint.subject LIKE :term ESCAPE '!' OR complaint.description LIKE :term ESCAPE '!')",
        { term },
      );
    }

    const sortColumn =
      COMPLAINT_SORT_COLUMNS[query.sortBy ?? 'createdAt'] ?? 'complaint.createdAt';
    qb.orderBy(sortColumn, query.order === 'asc' ? 'ASC' : 'DESC')
      .addOrderBy('complaint.id', 'DESC')
      .skip(skip)
      .take(take);

    const [complaints, total] = await qb.getManyAndCount();
    const ids = complaints.map((complaint) => complaint.id);
    const [updatesMap, attachmentsMap] = await Promise.all([
      this.loadUpdates(ids),
      this.caseAttachments.listForEntities(UploadEntityType.COMPLAINT, ids),
    ]);

    return {
      items: complaints.map((complaint) =>
        toComplaintDto(
          complaint,
          updatesMap.get(complaint.id) ?? [],
          attachmentsMap.get(complaint.id) ?? [],
        ),
      ),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async getById(actor: AuthenticatedUser, id: number): Promise<ComplaintDto> {
    const complaint = await this.findAccessibleComplaint(actor, id);
    return this.buildDetail(complaint);
  }

  async create(
    actor: AuthenticatedUser,
    dto: CreateComplaintDto,
    context?: RequestContext,
  ): Promise<ComplaintDto> {
    const link = await this.caseProperty.resolve(actor, dto, this.canManage(actor));
    const category = this.normalizeRequired(dto.category, 'category');
    const subject = this.normalizeRequired(dto.subject, 'subject');
    const description = this.normalizeRequired(dto.description, 'description');

    const complaintId = await this.dataSource.transaction(async (manager) => {
      const created = manager.create(Complaint, {
        userId: actor.id,
        propertyLinkId: link?.id ?? null,
        category,
        subject,
        description,
        status: ComplaintStatus.REGISTERED,
        assignedToUserId: null,
        adminResponse: null,
        respondedByUserId: null,
        respondedAt: null,
      });
      await manager.save(created);

      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.COMPLAINT_CREATED,
        module: 'complaints',
        entityType: 'Complaint',
        entityId: created.id,
        description: 'Reclamo registrado',
        metadata: { status: created.status, category, propertyLinkId: link?.id ?? null },
        context,
        manager,
      });

      return created.id;
    });

    return this.getByIdInternal(complaintId);
  }

  async update(
    actor: AuthenticatedUser,
    id: number,
    dto: UpdateComplaintDto,
    context?: RequestContext,
  ): Promise<ComplaintDto> {
    const complaint = await this.findComplaintOrFail(id);
    const fields = ['status', 'assignedToUserId', 'adminResponse'] as const;
    const changedFields = fields.filter((field) => dto[field] !== undefined);
    if (changedFields.length === 0) {
      throw new BadRequestException('No hay campos para actualizar.');
    }

    const patch: Partial<Complaint> = {};
    if (dto.status !== undefined) {
      patch.status = dto.status;
    }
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
      }
    }
    const responded = adminResponse !== null;

    await this.dataSource.transaction(async (manager) => {
      await manager.update(Complaint, complaint.id, patch);

      if (responded && adminResponse !== null) {
        const updateRepo = manager.getRepository(ComplaintUpdate);
        const entry = updateRepo.create({
          complaintId: complaint.id,
          authorUserId: actor.id,
          status: dto.status ?? null,
          message: adminResponse,
        });
        await updateRepo.save(entry);
      }

      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.COMPLAINT_UPDATED,
        module: 'complaints',
        entityType: 'Complaint',
        entityId: complaint.id,
        description: 'Reclamo actualizado por administración',
        metadata: {
          fields: changedFields,
          previousStatus: complaint.status,
          newStatus: patch.status ?? complaint.status,
        },
        context,
        manager,
      });

      if (responded) {
        await this.auditService.record({
          userId: actor.id,
          action: AUDIT_ACTIONS.COMPLAINT_RESPONDED,
          module: 'complaints',
          entityType: 'Complaint',
          entityId: complaint.id,
          description: 'Respuesta administrativa registrada en el reclamo',
          metadata: { status: patch.status ?? complaint.status },
          context,
          manager,
        });
      }
    });

    return this.getByIdInternal(complaint.id);
  }

  async addUpdate(
    actor: AuthenticatedUser,
    id: number,
    dto: CreateComplaintUpdateDto,
    context?: RequestContext,
  ): Promise<ComplaintDto> {
    const complaint = await this.findComplaintOrFail(id);
    const message = this.normalizeRequired(dto.message, 'message');

    await this.dataSource.transaction(async (manager) => {
      const updateRepo = manager.getRepository(ComplaintUpdate);
      const entry = updateRepo.create({
        complaintId: complaint.id,
        authorUserId: actor.id,
        status: dto.status ?? null,
        message,
      });
      await updateRepo.save(entry);

      if (dto.status !== undefined) {
        await manager.update(Complaint, complaint.id, { status: dto.status });
      }

      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.COMPLAINT_UPDATE_ADDED,
        module: 'complaints',
        entityType: 'Complaint',
        entityId: complaint.id,
        description: 'Seguimiento de reclamo registrado',
        metadata: {
          status: dto.status ?? null,
          previousStatus: complaint.status,
        },
        context,
        manager,
      });
    });

    return this.getByIdInternal(complaint.id);
  }

  async attachEvidence(
    actor: AuthenticatedUser,
    id: number,
    fileId: number,
    context?: RequestContext,
  ): Promise<ComplaintDto> {
    const canManage = this.canManage(actor);
    if (!canManage && !actor.permissions.includes('complaints.create')) {
      throw new ForbiddenException('No tienes permisos para adjuntar evidencias.');
    }

    const complaint = await this.findAccessibleComplaint(actor, id);
    if (complaint.status === ComplaintStatus.CLOSED) {
      throw new BadRequestException('No se pueden adjuntar evidencias a un reclamo cerrado.');
    }

    const attachments = await this.caseAttachments.addAttachment(
      UploadEntityType.COMPLAINT,
      complaint.id,
      fileId,
      actor,
    );

    await this.auditService.record({
      userId: actor.id,
      action: AUDIT_ACTIONS.COMPLAINT_ATTACHMENT_ADDED,
      module: 'complaints',
      entityType: 'Complaint',
      entityId: complaint.id,
      description: 'Evidencia adjuntada a un reclamo',
      metadata: { fileId, attachmentsCount: attachments.length },
      context,
    });

    return this.getByIdInternal(complaint.id);
  }

  private canManage(actor: AuthenticatedUser): boolean {
    return actor.permissions.includes('complaints.manage');
  }

  private async findComplaintOrFail(id: number): Promise<Complaint> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundException('Reclamo no encontrado.');
    }
    const complaint = await this.complaintsRepository.findOne({
      where: { id },
      relations: { user: true, propertyLink: true, assignedTo: true, respondedBy: true },
    });
    if (!complaint) {
      throw new NotFoundException('Reclamo no encontrado.');
    }
    return complaint;
  }

  private async findAccessibleComplaint(
    actor: AuthenticatedUser,
    id: number,
  ): Promise<Complaint> {
    const complaint = await this.findComplaintOrFail(id);
    if (!this.canManage(actor) && complaint.userId !== actor.id) {
      throw new NotFoundException('Reclamo no encontrado.');
    }
    return complaint;
  }

  private async loadUpdates(ids: readonly number[]): Promise<Map<number, ComplaintUpdateDto[]>> {
    const map = new Map<number, ComplaintUpdateDto[]>();
    const uniqueIds = [...new Set(ids.filter((id) => Number.isInteger(id) && id > 0))];
    if (uniqueIds.length === 0) {
      return map;
    }

    const updates = await this.updatesRepository.find({
      where: { complaintId: In(uniqueIds) },
      relations: { author: true },
      order: { createdAt: 'ASC', id: 'ASC' },
    });

    for (const update of updates) {
      const list = map.get(update.complaintId) ?? [];
      list.push({
        id: update.id,
        authorUserId: update.authorUserId,
        author: toBasicUserDto(update.author),
        status: update.status,
        message: update.message,
        createdAt: update.createdAt,
      });
      map.set(update.complaintId, list);
    }
    return map;
  }

  private async buildDetail(complaint: Complaint): Promise<ComplaintDto> {
    const [updatesMap, attachmentsMap] = await Promise.all([
      this.loadUpdates([complaint.id]),
      this.caseAttachments.listForEntities(UploadEntityType.COMPLAINT, [complaint.id]),
    ]);
    return toComplaintDto(
      complaint,
      updatesMap.get(complaint.id) ?? [],
      attachmentsMap.get(complaint.id) ?? [],
    );
  }

  private async getByIdInternal(id: number): Promise<ComplaintDto> {
    return this.buildDetail(await this.findComplaintOrFail(id));
  }

  private normalizeRequired(value: string, field: string): string {
    const trimmed = value.trim();
    if (!trimmed) {
      throw new BadRequestException(`${field} no puede estar vacío.`);
    }
    return trimmed;
  }
}
