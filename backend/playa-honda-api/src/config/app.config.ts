import { registerAs } from '@nestjs/config';
import type { ConfigService } from '@nestjs/config';

export const API_PREFIX = 'api/v1';

export const NODE_ENVIRONMENTS = ['development', 'test', 'production'] as const;
export type NodeEnvironment = (typeof NODE_ENVIRONMENTS)[number];

export const DEFAULT_CORS_ORIGINS = [
  'http://localhost:8100',
  'http://127.0.0.1:8100',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'capacitor://localhost',
  'http://localhost',
  'https://localhost',
].join(',');

export interface AppConfig {
  env: NodeEnvironment;
  port: number;
  host: string;
  corsOrigins: string[];
  throttleTtlMs: number;
  throttleLimit: number;
  swaggerEnabled: boolean;
  trustProxyHops: number;
}

function toInt(value: string | undefined, fallback: number): number {
  if (value === undefined || value.trim() === '') {
    return fallback;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value.trim() === '') {
    return fallback;
  }
  return ['true', '1', 'yes', 'si', 'sí'].includes(value.trim().toLowerCase());
}

function toList(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export const appConfig = registerAs('app', (): AppConfig => {
  const env = (process.env.NODE_ENV ?? 'development') as NodeEnvironment;
  return {
    env,
    port: toInt(process.env.PORT, 3000),
    host: process.env.HOST ?? '127.0.0.1',
    corsOrigins: toList(process.env.CORS_ORIGINS ?? DEFAULT_CORS_ORIGINS),
    throttleTtlMs: toInt(process.env.THROTTLE_TTL_MS, 60_000),
    throttleLimit: toInt(process.env.THROTTLE_LIMIT, 100),
    swaggerEnabled: toBoolean(process.env.SWAGGER_ENABLED, env !== 'production'),
    trustProxyHops: toInt(process.env.TRUST_PROXY_HOPS, 0),
  };
});

export function getAppConfig(configService: ConfigService): AppConfig {
  return configService.getOrThrow<AppConfig>('app');
}
