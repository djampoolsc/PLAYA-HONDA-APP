import type { UploadAttachment } from '../../database/app/entities/upload-attachment.entity.js';
import type { User } from '../../database/app/entities/user.entity.js';
import type { BasicUserDto, CaseAttachmentDto } from './cases.types.js';

export function toBasicUserDto(user: User | null | undefined): BasicUserDto | null {
  if (!user) {
    return null;
  }
  return { id: user.id, firstName: user.firstName, lastName: user.lastName };
}

export function toCaseAttachmentDto(attachment: UploadAttachment): CaseAttachmentDto {
  return {
    id: attachment.id,
    fileId: attachment.fileId,
    originalName: attachment.file.originalName,
    mimeType: attachment.file.mimeType,
    sizeBytes: attachment.file.sizeBytes,
    createdAt: attachment.createdAt,
  };
}
