import { registerAs } from '@nestjs/config';
import type { ConfigService } from '@nestjs/config';

export const DEFAULT_UPLOAD_DIR = 'storage/uploads';
export const DEFAULT_UPLOAD_MAX_SIZE_BYTES = 5 * 1024 * 1024;

export interface UploadsConfig {
  dir: string;
  maxFileSizeBytes: number;
}

export const uploadsConfig = registerAs('uploads', (): UploadsConfig => {
  const dir = process.env.UPLOAD_DIR?.trim();
  const rawMax = Number(process.env.UPLOAD_MAX_SIZE_BYTES);
  return {
    dir: dir && dir.length > 0 ? dir : DEFAULT_UPLOAD_DIR,
    maxFileSizeBytes:
      Number.isFinite(rawMax) && rawMax > 0 ? rawMax : DEFAULT_UPLOAD_MAX_SIZE_BYTES,
  };
});

export function getUploadsConfig(configService: ConfigService): UploadsConfig {
  return configService.getOrThrow<UploadsConfig>('uploads');
}
