import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import argon2 from 'argon2';
import mysql from 'mysql2/promise';
import { DataSource } from 'typeorm';

import { ROLE_CODES } from '../../../common/constants/access-control.constants.js';
import {
  PropertyLinkStatus,
  PropertyVerificationMethod,
  UserStatus,
} from '../entities/enums.js';
import { PropertyLink } from '../entities/property-link.entity.js';
import { Role } from '../entities/role.entity.js';
import { User } from '../entities/user.entity.js';
import { APP_ENTITIES } from '../entities/index.js';
import { DEMO_SEED_PASSWORD } from './seed-runner.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface SslOptions {
  minVersion: 'TLSv1.2';
  rejectUnauthorized: boolean;
  ca?: string;
}

interface OriginalOwnerRow {
  id_propietario: number;
  usuario: string | null;
  documento: string | null;
  nombre_completo: string | null;
  email: string | null;
  telefono: string | null;
  estado: string | null;
  codigo: string | null;
}

interface OwnerAccount {
  ownerId: number;
  usuario: string | null;
  document: string | null;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  state: string | null;
  propertyCodes: string[];
}

export interface ResidentSeedSummary {
  owners: number;
  usersCreated: number;
  usersExisting: number;
  linksCreated: number;
  linksUpdated: number;
  generatedEmails: number;
  documentsOmitted: number;
}

function toBoolean(value: string | undefined): boolean {
  return ['true', '1', 'yes', 'si', 'sí'].includes((value ?? '').trim().toLowerCase());
}

/** TiDB Cloud exige TLS aunque DB_SSL no esté definido en el .env local. */
function buildSsl(host: string): SslOptions | undefined {
  const requiresTls = toBoolean(process.env.DB_SSL) || host.includes('tidbcloud');
  if (!requiresTls) {
    return undefined;
  }
  const caPath = process.env.DB_SSL_CA_PATH?.trim();
  return {
    minVersion: 'TLSv1.2',
    rejectUnauthorized: true,
    ...(caPath ? { ca: readFileSync(resolve(caPath), 'utf8') } : {}),
  };
}

function toPort(value: string | undefined, fallback: number): number {
  const parsed = Number(value ?? fallback);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function normalizeEmail(value: string | null | undefined): string | null {
  const email = (value ?? '').trim().toLowerCase();
  return EMAIL_PATTERN.test(email) && email.length <= 150 ? email : null;
}

function slugify(value: string | null | undefined): string {
  return (value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '');
}

function splitFullName(fullName: string | null): { firstName: string; lastName: string } {
  const value = (fullName ?? '').trim();
  const comma = value.indexOf(',');
  if (comma === -1) {
    return {
      firstName: (value || 'Propietario').slice(0, 100),
      lastName: '',
    };
  }
  const lastName = value.slice(0, comma).trim().slice(0, 100);
  const firstName = (value.slice(comma + 1).trim() || 'Propietario').slice(0, 100);
  return { firstName, lastName };
}

function uniqueEmail(base: string, ownerId: number, usedEmails: Set<string>): string {
  if (!usedEmails.has(base)) {
    return base;
  }
  const [local, domain] = base.split('@');
  let candidate = `${local}.${ownerId}@${domain}`;
  let suffix = 1;
  while (usedEmails.has(candidate)) {
    suffix += 1;
    candidate = `${local}.${ownerId}.${suffix}@${domain}`;
  }
  return candidate;
}

async function loadOwnersFromOriginalDatabase(): Promise<OwnerAccount[]> {
  const host = process.env.DB_ORIGINAL_HOST ?? '127.0.0.1';
  const connection = await mysql.createConnection({
    host,
    port: toPort(process.env.DB_ORIGINAL_PORT, 3306),
    user: process.env.DB_ORIGINAL_USER ?? '',
    password: process.env.DB_ORIGINAL_PASSWORD ?? '',
    database: process.env.DB_ORIGINAL_NAME ?? 'wevjwbte_playahon_data',
    ssl: buildSsl(host),
    dateStrings: true,
  });

  try {
    // Solo lectura. Nunca se selecciona la columna `clave` (contraseña heredada).
    const [rows] = await connection.query<mysql.RowDataPacket[]>(
      `SELECT p.id_propietario, p.usuario, p.documento, p.nombre_completo, p.email, p.telefono, p.estado,
              pr.codigo
         FROM Propietarios p
         INNER JOIN Propiedades pr ON pr.id_propietario = p.id_propietario
        ORDER BY p.id_propietario, pr.codigo`,
    );

    const owners = new Map<number, OwnerAccount>();
    for (const raw of rows as OriginalOwnerRow[]) {
      const ownerId = Number(raw.id_propietario);
      const code = (raw.codigo ?? '').trim();
      let owner = owners.get(ownerId);
      if (!owner) {
        owner = {
          ownerId,
          usuario: raw.usuario,
          document: raw.documento,
          fullName: raw.nombre_completo,
          email: raw.email,
          phone: raw.telefono,
          state: raw.estado,
          propertyCodes: [],
        };
        owners.set(ownerId, owner);
      }
      if (code && !owner.propertyCodes.includes(code)) {
        owner.propertyCodes.push(code);
      }
    }
    return [...owners.values()];
  } finally {
    await connection.end();
  }
}

function createAppDataSource(): DataSource {
  const host = process.env.DB_APP_HOST ?? '127.0.0.1';
  return new DataSource({
    type: 'mysql',
    host,
    port: toPort(process.env.DB_APP_PORT, 3306),
    username: process.env.DB_APP_USER ?? '',
    password: process.env.DB_APP_PASSWORD ?? '',
    database: process.env.DB_APP_NAME ?? 'playa_honda_app',
    ssl: buildSsl(host),
    entities: [...APP_ENTITIES],
    synchronize: false,
    migrationsRun: false,
    logging: false,
    extra: { charset: 'utf8mb4', multipleStatements: false },
  });
}

/**
 * Registra en la base de la aplicación a todos los propietarios de la base original
 * que tienen al menos una propiedad: usuario RESIDENT activo, contraseña DemoPass123!
 * y vínculo VERIFIED con cada una de sus propiedades. Es idempotente.
 */
export async function runResidentSeeds(): Promise<ResidentSeedSummary> {
  const envFile = resolve(process.cwd(), '.env');
  if (existsSync(envFile) && typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(envFile);
  }

  const owners = await loadOwnersFromOriginalDatabase();
  const dataSource = createAppDataSource();
  await dataSource.initialize();

  const summary: ResidentSeedSummary = {
    owners: owners.length,
    usersCreated: 0,
    usersExisting: 0,
    linksCreated: 0,
    linksUpdated: 0,
    generatedEmails: 0,
    documentsOmitted: 0,
  };

  try {
    const passwordHash = await argon2.hash(DEMO_SEED_PASSWORD, { type: argon2.argon2id });

    await dataSource.transaction(async (manager) => {
      const residentRole = await manager.findOne(Role, { where: { code: ROLE_CODES.RESIDENT } });
      if (!residentRole) {
        throw new Error('El rol RESIDENT no está configurado. Ejecuta primero las semillas.');
      }
      const adminUser = await manager.findOne(User, { where: { email: 'admin@playahonda.test' } });

      const existingUsers = await manager.find(User);
      const userByEmail = new Map(existingUsers.map((user) => [user.email.toLowerCase(), user]));
      const userByDni = new Map(
        existingUsers.filter((user) => user.dni).map((user) => [user.dni as string, user]),
      );
      const usedEmails = new Set(userByEmail.keys());
      const usedDnis = new Set(userByDni.keys());
      const now = new Date();

      for (const owner of owners) {
        const generated = !normalizeEmail(owner.email) && !normalizeEmail(owner.usuario);
        const baseEmail =
          normalizeEmail(owner.email) ??
          normalizeEmail(owner.usuario) ??
          `${slugify(owner.usuario) || `propietario${owner.ownerId}`}@playahonda.test`;

        const rawDocument = (owner.document ?? '').trim().slice(0, 20);
        let user: User | null = userByEmail.get(baseEmail) ?? null;
        if (!user && rawDocument) {
          user = userByDni.get(rawDocument) ?? null;
        }
        if (!user) {
          const email = uniqueEmail(baseEmail, owner.ownerId, usedEmails);
          usedEmails.add(email);
          let dni: string | null = rawDocument || null;
          if (dni && usedDnis.has(dni)) {
            summary.documentsOmitted += 1;
            dni = null;
          }
          const { firstName, lastName } = splitFullName(owner.fullName);
          user = await manager.save(
            User,
            manager.create(User, {
              roleId: residentRole.id,
              firstName,
              lastName,
              dni,
              email,
              phone: (owner.phone ?? '').trim().slice(0, 30) || null,
              passwordHash,
              status: UserStatus.ACTIVE,
              lastLoginAt: null,
            }),
          );
          userByEmail.set(email, user);
          if (dni) {
            usedDnis.add(dni);
            userByDni.set(dni, user);
          }
          if (generated) {
            summary.generatedEmails += 1;
          }
          summary.usersCreated += 1;
        } else {
          summary.usersExisting += 1;
        }

        for (const propertyCode of owner.propertyCodes) {
          const existingLink = await manager.findOne(PropertyLink, {
            where: {
              userId: user.id,
              originalOwnerId: owner.ownerId,
              originalPropertyCode: propertyCode,
            },
          });

          if (!existingLink) {
            await manager.save(
              PropertyLink,
              manager.create(PropertyLink, {
                userId: user.id,
                originalOwnerId: owner.ownerId,
                originalPropertyCode: propertyCode,
                verificationMethod: PropertyVerificationMethod.ADMIN_REVIEW,
                status: PropertyLinkStatus.VERIFIED,
                reviewedByUserId: adminUser?.id ?? null,
                reviewedAt: now,
                rejectionReason: null,
              }),
            );
            summary.linksCreated += 1;
          } else if (existingLink.status !== PropertyLinkStatus.VERIFIED) {
            existingLink.status = PropertyLinkStatus.VERIFIED;
            existingLink.verificationMethod = PropertyVerificationMethod.ADMIN_REVIEW;
            existingLink.reviewedByUserId = adminUser?.id ?? null;
            existingLink.reviewedAt = now;
            existingLink.rejectionReason = null;
            await manager.save(existingLink);
            summary.linksUpdated += 1;
          }
        }
      }
    });
  } finally {
    await dataSource.destroy();
  }

  return summary;
}
