import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AUDIT_ACTIONS } from '../../common/constants/audit-actions.constants.js';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
import type { RequestContext } from '../../common/utils/request-context.js';
import { getUploadsConfig } from '../../config/uploads.config.js';
import { APP_CONNECTION } from '../../database/connection-names.js';
import { StorageDriver } from '../../database/app/entities/enums.js';
import { Upload } from '../../database/app/entities/upload.entity.js';
import { AuditService } from '../audit/audit.service.js';
import { toUploadDto } from './uploads.mapper.js';
import type { UploadDto, UploadedFilePayload } from './uploads.types.js';

const MIME_ALIASES: Record<string, string> = {
  'image/jpg': 'image/jpeg',
};

const ALLOWED_MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'application/pdf': '.pdf',
};

const MANAGE_PERMISSIONS: readonly string[] = [
  'complaints.manage',
  'observations.manage',
  'suggestions.manage',
  'incidents.manage',
  'admin.manage',
];

function sanitizeOriginalName(name: string, extension: string): string {
  const base = name.split(/[\\/]/).pop() ?? '';
  const cleaned = Array.from(base)
    .filter((char) => {
      const code = char.charCodeAt(0);
      return code >= 0x20 && code !== 0x7f;
    })
    .join('')
    .trim()
    .slice(0, 255);
  return cleaned.length > 0 ? cleaned : `archivo${extension}`;
}

function normalizeMimeType(value: string): string {
  const normalized = value.trim().toLowerCase();
  return MIME_ALIASES[normalized] ?? normalized;
}

function detectMimeType(buffer: Buffer): string | null {
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return 'image/jpeg';
  }
  if (
    buffer.length >= 6 &&
    (buffer.subarray(0, 6).toString('ascii') === 'GIF87a' ||
      buffer.subarray(0, 6).toString('ascii') === 'GIF89a')
  ) {
    return 'image/gif';
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  if (buffer.length >= 4 && buffer.subarray(0, 4).toString('ascii') === '%PDF') {
    return 'application/pdf';
  }
  return null;
}

/** Guarda archivos en disco local y registra sus metadatos en uploads. */
@Injectable()
export class UploadsService {
  constructor(
    @InjectRepository(Upload, APP_CONNECTION)
    private readonly uploadsRepository: Repository<Upload>,
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
  ) {}

  async upload(
    actor: AuthenticatedUser,
    file: UploadedFilePayload | undefined,
    context?: RequestContext,
  ): Promise<UploadDto> {
    if (!file) {
      throw new BadRequestException('El archivo es obligatorio en el campo file.');
    }
    if (!file.buffer || file.buffer.length <= 0) {
      throw new BadRequestException('El archivo está vacío.');
    }

    const config = getUploadsConfig(this.configService);
    if (file.buffer.length > config.maxFileSizeBytes) {
      throw new BadRequestException(
        `El archivo supera el tamaño máximo permitido (${config.maxFileSizeBytes} bytes).`,
      );
    }

    const mimeType = normalizeMimeType(file.mimetype);
    const extension = ALLOWED_MIME_EXTENSIONS[mimeType];
    if (!extension) {
      throw new BadRequestException(
        'Tipo de archivo no permitido. Usa imágenes JPG, PNG, WEBP o GIF, o PDF.',
      );
    }

    const detectedMimeType = detectMimeType(file.buffer);
    if (!detectedMimeType || detectedMimeType !== mimeType) {
      throw new BadRequestException(
        'El contenido del archivo no coincide con su tipo declarado.',
      );
    }

    const originalName = sanitizeOriginalName(file.originalname, extension);
    const storedName = `${randomUUID()}${extension}`;
    const uploadsDir = this.resolveUploadsDir(config.dir);
    await mkdir(uploadsDir, { recursive: true });
    const absolutePath = path.join(uploadsDir, storedName);
    await writeFile(absolutePath, file.buffer);

    let saved: Upload | null = null;
    try {
      saved = await this.uploadsRepository.save(
        this.uploadsRepository.create({
          uploaderUserId: actor.id,
          originalName,
          storedName,
          mimeType,
          sizeBytes: file.buffer.length,
          storageDriver: StorageDriver.LOCAL,
          storagePath: absolutePath,
        }),
      );

      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.UPLOAD_CREATED,
        module: 'uploads',
        entityType: 'Upload',
        entityId: saved.id,
        description: 'Archivo subido',
        metadata: { mimeType, sizeBytes: file.buffer.length, originalName },
        context,
      });

      return toUploadDto(saved);
    } catch (error) {
      await rm(absolutePath, { force: true });
      if (saved?.id) {
        await this.uploadsRepository.delete({ id: saved.id });
      }
      throw error;
    }
  }

  async getFileForDownload(
    actor: AuthenticatedUser,
    id: number,
  ): Promise<{ upload: Upload; content: Buffer }> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundException('Archivo no encontrado.');
    }
    const upload = await this.uploadsRepository.findOne({ where: { id } });
    if (!upload) {
      throw new NotFoundException('Archivo no encontrado.');
    }
    if (upload.uploaderUserId !== actor.id && !this.canManageAny(actor)) {
      throw new NotFoundException('Archivo no encontrado.');
    }

    const config = getUploadsConfig(this.configService);
    const absolutePath = path.join(
      this.resolveUploadsDir(config.dir),
      path.basename(upload.storedName),
    );
    try {
      const content = await readFile(absolutePath);
      return { upload, content };
    } catch {
      throw new NotFoundException('El archivo no está disponible.');
    }
  }

  private canManageAny(actor: AuthenticatedUser): boolean {
    return actor.permissions.some((permission) => MANAGE_PERMISSIONS.includes(permission));
  }

  private resolveUploadsDir(dir: string): string {
    return path.isAbsolute(dir) ? dir : path.resolve(process.cwd(), dir);
  }
}
