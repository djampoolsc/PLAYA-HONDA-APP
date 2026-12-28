import type { Upload } from '../../database/app/entities/upload.entity.js';
import type { UploadDto } from './uploads.types.js';

export function toUploadDto(upload: Upload): UploadDto {
  return {
    id: upload.id,
    originalName: upload.originalName,
    mimeType: upload.mimeType,
    sizeBytes: upload.sizeBytes,
    storageDriver: upload.storageDriver,
    createdAt: upload.createdAt,
  };
}
