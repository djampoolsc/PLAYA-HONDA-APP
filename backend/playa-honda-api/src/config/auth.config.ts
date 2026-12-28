import { registerAs } from '@nestjs/config';
import type { ConfigService } from '@nestjs/config';

export interface AuthConfig {
  accessSecret: string;
  accessTtlSeconds: number;
  refreshTtlSeconds: number;
  issuer: string;
  audience: string;
}

function toInt(value: string | undefined, fallback: number): number {
  if (value === undefined || value.trim() === '') {
    return fallback;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const authConfig = registerAs('auth', (): AuthConfig => {
  const refreshTtlDays = toInt(process.env.JWT_REFRESH_TTL_DAYS, 30);
  return {
    accessSecret: process.env.JWT_ACCESS_SECRET ?? '',
    accessTtlSeconds: toInt(process.env.JWT_ACCESS_TTL_SECONDS, 900),
    refreshTtlSeconds: refreshTtlDays * 24 * 60 * 60,
    issuer: process.env.JWT_ISSUER ?? 'playa-honda-api',
    audience: process.env.JWT_AUDIENCE ?? 'playa-honda-app',
  };
});

export function getAuthConfig(configService: ConfigService): AuthConfig {
  return configService.getOrThrow<AuthConfig>('auth');
}
