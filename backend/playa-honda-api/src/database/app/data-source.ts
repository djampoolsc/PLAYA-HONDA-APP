import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { DataSource } from 'typeorm';

/**
 * DataSource para la CLI de TypeORM (migraciones y semillas).
 * Se ejecuta sobre los archivos compilados de dist; carga .env desde la raíz del proyecto.
 * Debe exportar una sola instancia de DataSource.
 */
const envFile = resolve(process.cwd(), '.env');
if (existsSync(envFile) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envFile);
}

function toPort(value: string | undefined): number {
  const parsed = Number(value ?? 3306);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 3306;
}

const dataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_APP_HOST ?? '127.0.0.1',
  port: toPort(process.env.DB_APP_PORT),
  username: process.env.DB_APP_USER ?? '',
  password: process.env.DB_APP_PASSWORD ?? '',
  database: process.env.DB_APP_NAME ?? 'playa_honda_app',
  entities: [join(import.meta.dirname, 'entities', '*.entity.js')],
  migrations: [join(import.meta.dirname, 'migrations', '*.js')],
  synchronize: false,
  migrationsRun: false,
  logging: false,
  extra: {
    charset: 'utf8mb4',
    multipleStatements: false,
  },
});

export default dataSource;
