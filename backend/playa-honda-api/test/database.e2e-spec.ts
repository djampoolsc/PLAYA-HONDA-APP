import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { DataSource } from 'typeorm';

import { validateEnvironment } from '../src/config/validation.config.js';
import { AuditLog } from '../src/database/app/entities/audit-log.entity.js';
import { ComplaintUpdate } from '../src/database/app/entities/complaint-update.entity.js';
import { Complaint } from '../src/database/app/entities/complaint.entity.js';
import { Device } from '../src/database/app/entities/device.entity.js';
import {
  ComplaintStatus,
  DevicePlatform,
  NewsCategory,
  NewsStatus,
  PropertyLinkStatus,
  PropertyVerificationMethod,
  UserStatus,
} from '../src/database/app/entities/enums.js';
import { IncidentUpdate } from '../src/database/app/entities/incident-update.entity.js';
import { Incident } from '../src/database/app/entities/incident.entity.js';
import { News } from '../src/database/app/entities/news.entity.js';
import { NotificationDelivery } from '../src/database/app/entities/notification-delivery.entity.js';
import { Notification } from '../src/database/app/entities/notification.entity.js';
import { ObservationUpdate } from '../src/database/app/entities/observation-update.entity.js';
import { Observation } from '../src/database/app/entities/observation.entity.js';
import { PasswordResetToken } from '../src/database/app/entities/password-reset-token.entity.js';
import { Permission } from '../src/database/app/entities/permission.entity.js';
import { PropertyLink } from '../src/database/app/entities/property-link.entity.js';
import { RolePermission } from '../src/database/app/entities/role-permission.entity.js';
import { Role } from '../src/database/app/entities/role.entity.js';
import { Session } from '../src/database/app/entities/session.entity.js';
import { Suggestion } from '../src/database/app/entities/suggestion.entity.js';
import { UploadAttachment } from '../src/database/app/entities/upload-attachment.entity.js';
import { Upload } from '../src/database/app/entities/upload.entity.js';
import { User } from '../src/database/app/entities/user.entity.js';
import { Visitor } from '../src/database/app/entities/visitor.entity.js';

const entities = [
  AuditLog,
  Complaint,
  ComplaintUpdate,
  Device,
  Incident,
  IncidentUpdate,
  News,
  Notification,
  NotificationDelivery,
  Observation,
  ObservationUpdate,
  PasswordResetToken,
  Permission,
  PropertyLink,
  Role,
  RolePermission,
  Session,
  Suggestion,
  Upload,
  UploadAttachment,
  User,
  Visitor,
];

describe('Base de datos de la aplicación (e2e)', () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    const envFile = resolve(process.cwd(), '.env');
    if (existsSync(envFile) && typeof process.loadEnvFile === 'function') {
      process.loadEnvFile(envFile);
    }
    const env = validateEnvironment(process.env);

    dataSource = new DataSource({
      type: 'mysql',
      host: env.DB_APP_HOST,
      port: env.DB_APP_PORT,
      username: env.DB_APP_USER,
      password: env.DB_APP_PASSWORD,
      database: env.DB_APP_NAME,
      entities,
      synchronize: false,
      migrationsRun: false,
      logging: false,
      extra: { charset: 'utf8mb4', multipleStatements: false },
    });
    await dataSource.initialize();
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('todas las entidades tienen su tabla en la migración inicial', async () => {
    expect(dataSource.entityMetadatas).toHaveLength(entities.length);

    const tableRows = await dataSource.query<Array<{ TABLE_NAME: string }>>(
      'SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()',
    );
    const tables = new Set(tableRows.map((row) => row.TABLE_NAME));

    for (const metadata of dataSource.entityMetadatas) {
      expect(tables.has(metadata.tableName), `falta la tabla ${metadata.tableName}`).toBe(true);
    }

    const migrationRows = await dataSource.query<Array<{ name: string }>>(
      'SELECT name FROM migrations',
    );
    expect(migrationRows.map((row) => row.name)).toContain('InitialSchema1798230000000');

    const fkRows = await dataSource.query<Array<{ total: number }>>(
      'SELECT COUNT(*) AS total FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE()',
    );
    expect(Number(fkRows[0]?.total)).toBeGreaterThanOrEqual(30);
  });

  it('inserta y relaciona entidades dentro de una transacción que se revierte', async () => {
    const runner = dataSource.createQueryRunner();
    await runner.connect();
    await runner.startTransaction();

    try {
      const suffix = `${Date.now()}_${Math.floor(Math.random() * 10_000)}`;

      const role = await runner.manager.save(
        Role,
        runner.manager.create(Role, {
          code: `E2E_${suffix}`,
          name: 'Rol de prueba e2e',
          description: null,
        }),
      );

      const user = await runner.manager.save(
        User,
        runner.manager.create(User, {
          roleId: role.id,
          firstName: 'Prueba',
          lastName: 'E2E',
          dni: `T${suffix}`.slice(0, 20),
          email: `e2e_${suffix}@example.test`,
          phone: null,
          passwordHash: 'hash-de-prueba-sin-uso',
          status: UserStatus.ACTIVE,
          lastLoginAt: null,
        }),
      );

      const link = await runner.manager.save(
        PropertyLink,
        runner.manager.create(PropertyLink, {
          userId: user.id,
          originalOwnerId: 999_999,
          originalPropertyCode: 'E2E-001',
          verificationMethod: PropertyVerificationMethod.DOCUMENT_AND_PROPERTY,
          status: PropertyLinkStatus.VERIFIED,
          reviewedByUserId: null,
          reviewedAt: null,
          rejectionReason: null,
        }),
      );

      const visitor = await runner.manager.save(
        Visitor,
        runner.manager.create(Visitor, {
          propertyLinkId: link.id,
          registeredByUserId: user.id,
          validatedByUserId: null,
          fullName: 'Invitado de prueba',
          documentType: 'DNI',
          documentNumber: '00000000',
          visitDate: '2026-12-25',
          estimatedEntryAt: null,
          estimatedExitAt: null,
          guestsCount: 2,
          observations: null,
          authorizationCode: `QR-E2E-${suffix}`,
          status: 'AUTHORIZED',
          checkedInAt: null,
          checkedOutAt: null,
          cancelledAt: null,
        }),
      );
      expect(visitor.id).toBeGreaterThan(0);

      const complaint = await runner.manager.save(
        Complaint,
        runner.manager.create(Complaint, {
          userId: user.id,
          propertyLinkId: link.id,
          category: 'Prueba',
          subject: 'Reclamo de prueba e2e',
          description: 'Descripción de prueba',
          status: ComplaintStatus.REGISTERED,
          assignedToUserId: null,
          adminResponse: null,
          respondedByUserId: null,
          respondedAt: null,
        }),
      );

      await runner.manager.save(
        ComplaintUpdate,
        runner.manager.create(ComplaintUpdate, {
          complaintId: complaint.id,
          authorUserId: user.id,
          status: ComplaintStatus.UNDER_REVIEW,
          message: 'Seguimiento de prueba',
        }),
      );

      const loaded = await runner.manager.findOne(Complaint, {
        where: { id: complaint.id },
        relations: { updates: true },
      });
      expect(loaded?.updates).toHaveLength(1);

      const news = await runner.manager.save(
        News,
        runner.manager.create(News, {
          title: `Noticia de prueba ${suffix}`,
          summary: 'Resumen de prueba',
          content: 'Contenido de prueba',
          imageUrl: null,
          category: NewsCategory.EVENTOS,
          authorUserId: user.id,
          status: NewsStatus.DRAFT,
          isFeatured: false,
          publishedAt: null,
        }),
      );
      expect(news.id).toBeGreaterThan(0);

      const device = await runner.manager.save(
        Device,
        runner.manager.create(Device, {
          userId: user.id,
          platform: DevicePlatform.ANDROID,
          fcmToken: null,
          deviceName: 'Dispositivo e2e',
          appVersion: '1.0.0',
          lastSeenAt: null,
        }),
      );

      const notification = await runner.manager.save(
        Notification,
        runner.manager.create(Notification, {
          userId: user.id,
          title: 'Notificación de prueba',
          body: 'Cuerpo de prueba',
          type: 'E2E',
          data: { test: true },
          isRead: false,
          readAt: null,
        }),
      );

      await runner.manager.save(
        NotificationDelivery,
        runner.manager.create(NotificationDelivery, {
          notificationId: notification.id,
          deviceId: device.id,
          status: 'PENDING',
          errorMessage: null,
          sentAt: null,
        }),
      );

      await expect(
        runner.manager.save(
          Visitor,
          runner.manager.create(Visitor, {
            registeredByUserId: 2_147_483_000,
            fullName: 'Invitado sin usuario',
            visitDate: '2026-12-25',
            authorizationCode: `QR-FK-${suffix}`,
          }),
        ),
      ).rejects.toThrow();

      await runner.rollbackTransaction();
    } catch (error) {
      if (runner.isTransactionActive) {
        await runner.rollbackTransaction();
      }
      throw error;
    } finally {
      await runner.release();
    }
  });
});
