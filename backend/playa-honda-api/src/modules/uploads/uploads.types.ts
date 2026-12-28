import type { StorageDriver } from '../../database/app/entities/enums.js';

/** Archivo recibido por multer en memoria antes de guardarlo en disco. */
export interface UploadedFilePayload {
  fieldname: string;
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface UploadDto {
  id: number;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  storageDriver: StorageDriver;
  createdAt: Date;
}
