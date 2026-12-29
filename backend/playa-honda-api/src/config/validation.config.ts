import { plainToInstance, Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
  validateSync,
} from 'class-validator';

import {
  DEFAULT_CORS_ORIGINS,
  NODE_ENVIRONMENTS,
  type NodeEnvironment,
} from './app.config.js';

function toBoolean({ value }: { value: unknown }): unknown {
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (['true', '1', 'yes', 'si', 'sí'].includes(normalized)) {
      return true;
    }
    if (['false', '0', 'no'].includes(normalized)) {
      return false;
    }
  }
  return value;
}

/**
 * Variables de entorno de la API.
 * Las variables sin valor por defecto son obligatorias y detienen el arranque si faltan.
 */
export class EnvironmentVariables {
  @IsOptional()
  @IsEnum(NODE_ENVIRONMENTS)
  NODE_ENV: NodeEnvironment = 'development';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(65535)
  PORT = 3000;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  HOST = '127.0.0.1';

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  CORS_ORIGINS = DEFAULT_CORS_ORIGINS;

  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  SWAGGER_ENABLED?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10)
  TRUST_PROXY_HOPS = 0;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1000)
  THROTTLE_TTL_MS = 60_000;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  THROTTLE_LIMIT = 100;

  // Conexión MySQL de la aplicación (lectura y escritura).
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  DB_APP_HOST = '127.0.0.1';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  DB_APP_PORT = 3306;

  @IsString()
  @IsNotEmpty({ message: 'DB_APP_USER es obligatorio' })
  DB_APP_USER!: string;

  @IsString()
  DB_APP_PASSWORD = '';

  @IsString()
  @IsNotEmpty({ message: 'DB_APP_NAME es obligatorio' })
  DB_APP_NAME!: string;

  // Conexión MySQL original de la intranet (solo lectura).
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  DB_ORIGINAL_HOST = '127.0.0.1';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  DB_ORIGINAL_PORT = 3306;

  @IsString()
  @IsNotEmpty({ message: 'DB_ORIGINAL_USER es obligatorio' })
  DB_ORIGINAL_USER!: string;

  @IsString()
  DB_ORIGINAL_PASSWORD = '';

  @IsString()
  @IsNotEmpty({ message: 'DB_ORIGINAL_NAME es obligatorio' })
  DB_ORIGINAL_NAME!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  DB_CONNECTION_LIMIT = 10;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  DB_RETRY_ATTEMPTS = 3;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(60_000)
  DB_RETRY_DELAY_MS = 1000;

  // TLS para MySQL (obligatorio en TiDB Cloud).
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  DB_SSL = false;

  @IsOptional()
  @IsString()
  DB_SSL_CA_PATH?: string;

  // Archivos y evidencias (Fase 10).
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  UPLOAD_DIR = 'storage/uploads';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1024)
  @Max(25 * 1024 * 1024)
  UPLOAD_MAX_SIZE_BYTES = 5 * 1024 * 1024;

  // Firebase Cloud Messaging (opcional).
  // Autenticación JWT.
  @IsString()
  @MinLength(32, { message: 'JWT_ACCESS_SECRET debe tener al menos 32 caracteres' })
  @MaxLength(512)
  JWT_ACCESS_SECRET!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(60)
  @Max(86_400)
  JWT_ACCESS_TTL_SECONDS = 900;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(365)
  JWT_REFRESH_TTL_DAYS = 30;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  JWT_ISSUER = 'playa-honda-api';

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  JWT_AUDIENCE = 'playa-honda-app';

  // Firebase Cloud Messaging (opcional).
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  FIREBASE_ENABLED = false;

  @ValidateIf(
    (env: EnvironmentVariables) =>
      env.FIREBASE_ENABLED === true && !env.FIREBASE_SERVICE_ACCOUNT_JSON_BASE64,
  )
  @IsString()
  @IsNotEmpty({ message: 'FIREBASE_PROJECT_ID es obligatorio si FIREBASE_ENABLED=true' })
  FIREBASE_PROJECT_ID?: string;

  @ValidateIf(
    (env: EnvironmentVariables) =>
      env.FIREBASE_ENABLED === true && !env.FIREBASE_SERVICE_ACCOUNT_JSON_BASE64,
  )
  @IsEmail({}, { message: 'FIREBASE_CLIENT_EMAIL debe ser un correo válido' })
  FIREBASE_CLIENT_EMAIL?: string;

  @ValidateIf(
    (env: EnvironmentVariables) =>
      env.FIREBASE_ENABLED === true && !env.FIREBASE_SERVICE_ACCOUNT_JSON_BASE64,
  )
  @IsString()
  @IsNotEmpty({ message: 'FIREBASE_PRIVATE_KEY es obligatorio si FIREBASE_ENABLED=true' })
  FIREBASE_PRIVATE_KEY?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  FIREBASE_SERVICE_ACCOUNT_JSON_BASE64?: string;
}

export function validateEnvironment(raw: Record<string, unknown>): EnvironmentVariables {
  const instance = plainToInstance(EnvironmentVariables, raw, {
    enableImplicitConversion: false,
  });

  const errors = validateSync(instance, {
    skipMissingProperties: false,
    forbidUnknownValues: false,
  });

  if (errors.length > 0) {
    const details = errors
      .map((error) => `${error.property}: ${Object.values(error.constraints ?? {}).join(', ')}`)
      .join('; ');
    throw new Error(`Configuración de entorno inválida (${details}). Revisa el archivo .env.`);
  }

  return instance;
}
