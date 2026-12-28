import { registerAs } from '@nestjs/config';
import type { ConfigService } from '@nestjs/config';

export interface DatabaseConnectionConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  connectionLimit: number;
  retryAttempts: number;
  retryDelayMs: number;
}

export interface DatabaseConfig {
  app: DatabaseConnectionConfig;
  original: DatabaseConnectionConfig;
}

function toInt(value: string | undefined, fallback: number): number {
  if (value === undefined || value.trim() === '') {
    return fallback;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function buildConnectionConfig(prefix: 'DB_APP' | 'DB_ORIGINAL'): DatabaseConnectionConfig {
  return {
    host: process.env[`${prefix}_HOST`] ?? '127.0.0.1',
    port: toInt(process.env[`${prefix}_PORT`], 3306),
    username: process.env[`${prefix}_USER`] ?? '',
    password: process.env[`${prefix}_PASSWORD`] ?? '',
    database: process.env[`${prefix}_NAME`] ?? '',
    connectionLimit: toInt(process.env.DB_CONNECTION_LIMIT, 10),
    retryAttempts: toInt(process.env.DB_RETRY_ATTEMPTS, 3),
    retryDelayMs: toInt(process.env.DB_RETRY_DELAY_MS, 1000),
  };
}

export const databaseConfig = registerAs(
  'database',
  (): DatabaseConfig => ({
    app: buildConnectionConfig('DB_APP'),
    original: buildConnectionConfig('DB_ORIGINAL'),
  }),
);

export function getDatabaseConfig(configService: ConfigService): DatabaseConfig {
  return configService.getOrThrow<DatabaseConfig>('database');
}
