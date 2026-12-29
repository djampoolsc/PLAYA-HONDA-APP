import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { registerAs } from '@nestjs/config';
import type { ConfigService } from '@nestjs/config';

export interface DatabaseSslConfig {
  minVersion: 'TLSv1.2';
  rejectUnauthorized: boolean;
  ca?: string;
}

export interface DatabaseConnectionConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  connectionLimit: number;
  retryAttempts: number;
  retryDelayMs: number;
  ssl?: DatabaseSslConfig;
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

function toBoolean(value: string | undefined, fallback = false): boolean {
  if (value === undefined || value.trim() === '') {
    return fallback;
  }
  return ['true', '1', 'yes', 'si', 'sí'].includes(value.trim().toLowerCase());
}

/**
 * TLS opcional para las conexiones MySQL (lo exige, por ejemplo, TiDB Cloud).
 * Se activa con DB_SSL=true. DB_SSL_CA_PATH permite indicar un certificado CA propio.
 */
function buildSslConfig(): DatabaseSslConfig | undefined {
  if (!toBoolean(process.env.DB_SSL)) {
    return undefined;
  }
  const caPath = process.env.DB_SSL_CA_PATH?.trim();
  return {
    minVersion: 'TLSv1.2',
    rejectUnauthorized: true,
    ...(caPath ? { ca: readFileSync(resolve(caPath), 'utf8') } : {}),
  };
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
    ssl: buildSslConfig(),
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
