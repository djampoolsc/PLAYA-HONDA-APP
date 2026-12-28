import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
import { APP_CONNECTION } from '../../database/connection-names.js';
import { UploadEntityType } from '../../database/app/entities/enums.js';
import { UploadAttachment } from '../../database/app/entities/upload-attachment.entity.js';
import { Upload } from '../../database/app/entities/upload.entity.js';
import { toCaseAttachmentDto } from './cases.mappers.js';
import type { CaseAttachmentDto } from './cases.types.js';

/** Lista y asocia evidencias existentes con reclamos, observaciones o recomendaciones. */
@Injectable()
export class CaseAttachmentsService {
  constructor(
    @InjectRepository(UploadAttachment, APP_CONNECTION)
    private readonly attachmentsRepository: Repository<UploadAttachment>,
    @InjectRepository(Upload, APP_CONNECTION)
    private readonly uploadsRepository: Repository<Upload>,
  ) {}

  async listForEntities(
    entityType: UploadEntityType,
    entityIds: readonly number[],
  ): Promise<Map<number, CaseAttachmentDto[]>> {
    const map = new Map<number, CaseAttachmentDto[]>();
    const uniqueIds = [...new Set(entityIds.filter((id) => Number.isInteger(id) && id > 0))];
    if (uniqueIds.length === 0) {
      return map;
    }

    const attachments = await this.attachmentsRepository.find({
      where: { entityType, entityId: In(uniqueIds) },
      relations: { file: true },
      order: { createdAt: 'ASC', id: 'ASC' },
    });

    for (const attachment of attachments) {
      const list = map.get(attachment.entityId) ?? [];
      list.push(toCaseAttachmentDto(attachment));
      map.set(attachment.entityId, list);
    }
    return map;
  }

  async addAttachment(
    entityType: UploadEntityType,
    entityId: number,
    fileId: number,
    actor: AuthenticatedUser,
  ): Promise<CaseAttachmentDto[]> {
    const file = await this.uploadsRepository.findOne({ where: { id: fileId } });
    if (!file) {
      throw new NotFoundException('Archivo no encontrado.');
    }
    if (file.uploaderUserId !== actor.id) {
      throw new ForbiddenException('No puedes adjuntar un archivo de otro usuario.');
    }

    const existing = await this.attachmentsRepository.findOne({
      where: { fileId, entityType, entityId },
    });
    if (existing) {
      throw new ConflictException('El archivo ya está adjunto a este registro.');
    }

    const created = this.attachmentsRepository.create({ fileId, entityType, entityId });
    await this.attachmentsRepository.save(created);

    const map = await this.listForEntities(entityType, [entityId]);
    return map.get(entityId) ?? [];
  }
}
