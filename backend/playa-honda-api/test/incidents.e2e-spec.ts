import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import argon2 from 'argon2';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { APP_CONNECTION } from '../src/database/connection-names.js';
import { OriginalDatabaseService } from '../src/integrations/original-database/original-database.service.js';

interface OwnerPropertyRow {
  codigo: string;
  id_propietario: number;
  documento: string;
}

interface JwtPayload {
  sid: string;
}

const DEMO_PASSWORD = 'DemoPass123!';
const TEMP_EMAIL_PATTERN = 'e2e.incidents.%@example.test';
const PAST_DATE = '2026-12-20T10:00:00.000Z';
const FUTURE_DATE = '2099-01-01T00:00:00.000Z';

function decodeJwt(token: string): JwtPayload {
  const segment = token.split('.')[1] ?? '';
  return JSON.parse(Buffer.from(segment, 'base64url').toString('utf8')) as JwtPayload;
}

function authHeader(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

describe('Incidencias (e2e)', () => {
  let app: NestExpressApplication;
  let dataSource: DataSource;
  let originalDatabase: OriginalDatabaseService;

  const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const residentEmail = `e2e.incidents.resident.${suffix}@example.test`;
  const trackedSessionIds = new Set<string>();
  const createdIncidentIds = new Set<number>();
  const createdUploadIds = new Set<number>();

  let adminToken = '';
  let adminId = 0;
  let staffToken = '';
  let staffId = 0;
  let residentToken = '';
  let securityToken = '';
  let residentUserId = 0;
  let residentLinkId = 0;
  let samplePropertyCode = '';
  let maxAuditId = 0;

  let uploadResident1 = 0;
  let uploadResident2 = 0;
  let uploadAdmin = 0;

  const http = (): ReturnType<typeof request> => request(app.getHttpServer());

  function trackAccessToken(accessToken: string): void {
    trackedSessionIds.add(decodeJwt(accessToken).sid);
  }

  async function login(identifier: string): Promise<Record<string, unknown>> {
    const response = await http()
      .post('/api/v1/auth/login')
      .send({ identifier, password: DEMO_PASSWORD })
      .expect(200);
    const accessToken = String(response.body.data.accessToken);
    trackAccessToken(accessToken);
    return { token: accessToken, user: response.body.data.user as Record<string, unknown> };
  }

  async function cleanupTempUsers(): Promise<void> {
    const rows = await dataSource.query<Array<{ id: number }>>(
      'SELECT id FROM users WHERE email LIKE ?',
      [TEMP_EMAIL_PATTERN],
    );
    const ids = rows.map((row) => Number(row.id));
    if (ids.length === 0) {
      return;
    }
    const placeholders = ids.map(() => '?').join(', ');
    await dataSource.query(`DELETE FROM incidents WHERE reported_by_user_id IN (${placeholders})`, ids);
    await dataSource.query(`DELETE FROM uploads WHERE uploader_user_id IN (${placeholders})`, ids);
    await dataSource.query(`DELETE FROM users WHERE id IN (${placeholders})`, ids);
  }

  async function createUpload(uploaderUserId: number, name: string, storedName: string): Promise<number> {
    await dataSource.query(
      `INSERT INTO uploads
         (uploader_user_id, original_name, stored_name, mime_type, size_bytes, storage_driver, storage_path)
       VALUES (?, ?, ?, 'image/jpeg', 2048, 'LOCAL', ?)`,
      [uploaderUserId, name, storedName, `/tmp/${storedName}`],
    );
    const rows = await dataSource.query<Array<{ id: number }>>(
      'SELECT id FROM uploads WHERE stored_name = ?',
      [storedName],
    );
    const id = Number(rows[0]?.id ?? 0);
    if (!id) {
      throw new Error('No se pudo crear el archivo de prueba.');
    }
    createdUploadIds.add(id);
    return id;
  }

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();

    dataSource = app.get<DataSource>(getDataSourceToken(APP_CONNECTION));
    originalDatabase = app.get(OriginalDatabaseService);

    await cleanupTempUsers();

    const auditRows = await dataSource.query<Array<{ maxId: number | string | null }>>(
      'SELECT COALESCE(MAX(id), 0) AS maxId FROM audit_logs',
    );
    maxAuditId = Number(auditRows[0]?.maxId ?? 0);

    const roleRows = await dataSource.query<Array<{ id: number }>>(
      "SELECT id FROM roles WHERE code = 'RESIDENT'",
    );
    const roleId = Number(roleRows[0]?.id ?? 0);
    if (!roleId) {
      throw new Error('Falta el rol RESIDENT. Ejecuta las semillas.');
    }

    const appDniRows = await dataSource.query<Array<{ dni: string | null }>>(
      'SELECT dni FROM users WHERE dni IS NOT NULL',
    );
    const appDnis = new Set(appDniRows.map((row) => row.dni));

    const candidates = await originalDatabase.queryReadOnly<OwnerPropertyRow[]>(
      `SELECT pr.codigo, pr.id_propietario, p.documento
         FROM Propiedades pr
         INNER JOIN Propietarios p ON p.id_propietario = pr.id_propietario
        WHERE LOWER(TRIM(COALESCE(p.estado, ''))) = 'activo'
          AND p.documento IS NOT NULL
          AND TRIM(p.documento) <> ''
        ORDER BY pr.codigo
        LIMIT 100`,
    );
    const sample = candidates.find((row) => !appDnis.has(row.documento.trim()));
    if (!sample) {
      throw new Error('No hay una propiedad activa libre para la prueba e2e de incidencias.');
    }
    samplePropertyCode = sample.codigo;

    const passwordHash = await argon2.hash(DEMO_PASSWORD, { type: argon2.argon2id });
    await dataSource.query(
      `INSERT INTO users
         (role_id, first_name, last_name, dni, email, phone, password_hash, status,
          last_login_at, created_at, updated_at)
       VALUES (?, 'Prueba', 'E2E Incidencias', ?, ?, NULL, ?, 'ACTIVE', NULL, NOW(), NOW())`,
      [roleId, sample.documento.trim(), residentEmail, passwordHash],
    );
    const userRows = await dataSource.query<Array<{ id: number }>>(
      'SELECT id FROM users WHERE email = ?',
      [residentEmail],
    );
    residentUserId = Number(userRows[0]?.id ?? 0);
    if (!residentUserId) {
      throw new Error('No se pudo crear el residente temporal.');
    }

    const adminLogin = await login('admin@playahonda.test');
    adminToken = String(adminLogin.token);
    adminId = Number(adminLogin.user.id);

    const staffLogin = await login('staff@playahonda.test');
    staffToken = String(staffLogin.token);
    staffId = Number(staffLogin.user.id);

    residentToken = String((await login(residentEmail)).token);
    securityToken = String((await login('seguridad@playahonda.test')).token);

    const linkResponse = await http()
      .post('/api/v1/properties/links')
      .set(authHeader(adminToken))
      .send({ userId: residentUserId, propertyCode: samplePropertyCode })
      .expect(201);
    residentLinkId = Number(linkResponse.body.data.id);

    uploadResident1 = await createUpload(
      residentUserId,
      'fuga-1.jpg',
      `incidents-${suffix}-fuga1.jpg`,
    );
    uploadResident2 = await createUpload(
      residentUserId,
      'fuga-2.jpg',
      `incidents-${suffix}-fuga2.jpg`,
    );
    uploadAdmin = await createUpload(adminId, 'evidencia-admin.jpg', `incidents-${suffix}-admin.jpg`);
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.query('DELETE FROM audit_logs WHERE id > ?', [maxAuditId]);
      for (const id of createdIncidentIds) {
        await dataSource.query('DELETE FROM incidents WHERE id = ?', [id]);
      }
      for (const id of createdUploadIds) {
        await dataSource.query('DELETE FROM uploads WHERE id = ?', [id]);
      }
      await cleanupTempUsers();
      for (const sessionId of trackedSessionIds) {
        await dataSource.query('DELETE FROM sessions WHERE id = ?', [sessionId]);
      }
    }
    await app?.close();
  });

  it('gestiona incidencias propias, alcance por rol, seguimiento, estados y evidencias', async () => {
    const created = await http()
      .post('/api/v1/incidents')
      .set(authHeader(residentToken))
      .send({
        propertyCode: samplePropertyCode,
        type: 'agua',
        title: `Fuga ${suffix}`,
        description: 'Fuga de agua en el pasillo del bloque A.',
        location: 'Bloque A',
        occurredAt: PAST_DATE,
        priority: 'HIGH',
      })
      .expect(201);
    expect(created.body.data).toMatchObject({
      reportedByUserId: residentUserId,
      reportedBy: { id: residentUserId, firstName: 'Prueba', lastName: 'E2E Incidencias' },
      propertyLinkId: residentLinkId,
      propertyCode: samplePropertyCode,
      type: 'agua',
      title: `Fuga ${suffix}`,
      description: 'Fuga de agua en el pasillo del bloque A.',
      location: 'Bloque A',
      priority: 'HIGH',
      status: 'REGISTERED',
      assignedToUserId: null,
      assignedTo: null,
      resolvedAt: null,
      attachments: [],
      updates: [],
    });
    expect(created.body.data.occurredAt).toBeTruthy();
    const incidentResident = created.body.data as { id: number };
    createdIncidentIds.add(incidentResident.id);
    expect(JSON.stringify(created.body)).not.toContain('passwordHash');

    const securityCreated = await http()
      .post('/api/v1/incidents')
      .set(authHeader(securityToken))
      .send({
        type: 'seguridad',
        title: `Ronda ${suffix}`,
        description: 'Portón de acceso sin cierre correcto.',
        occurredAt: PAST_DATE,
      })
      .expect(201);
    expect(securityCreated.body.data).toMatchObject({
      propertyLinkId: null,
      propertyCode: null,
      type: 'seguridad',
      title: `Ronda ${suffix}`,
      location: null,
      priority: 'MEDIUM',
      status: 'REGISTERED',
      assignedToUserId: null,
      resolvedAt: null,
    });
    const incidentSecurity = securityCreated.body.data as { id: number };
    createdIncidentIds.add(incidentSecurity.id);

    await http()
      .post('/api/v1/incidents')
      .set(authHeader(residentToken))
      .send({ type: 'agua', description: 'Sin título', occurredAt: PAST_DATE })
      .expect(400);
    await http()
      .post('/api/v1/incidents')
      .set(authHeader(residentToken))
      .send({ type: 'agua', title: 'Fecha inválida', description: 'Descripción', occurredAt: 'abc' })
      .expect(400);
    await http()
      .post('/api/v1/incidents')
      .set(authHeader(residentToken))
      .send({
        type: 'agua',
        title: 'Fecha futura',
        description: 'Descripción',
        occurredAt: FUTURE_DATE,
      })
      .expect(400);
    await http()
      .post('/api/v1/incidents')
      .set(authHeader(residentToken))
      .send({
        type: 'agua',
        title: 'Prioridad inválida',
        description: 'Descripción',
        occurredAt: PAST_DATE,
        priority: 'INVALIDA',
      })
      .expect(400);
    await http()
      .post('/api/v1/incidents')
      .set(authHeader(residentToken))
      .send({
        propertyCode: 'NO-EXISTE-999',
        type: 'agua',
        title: 'Propiedad ajena',
        description: 'Descripción',
        occurredAt: PAST_DATE,
      })
      .expect(403);
    await http()
      .post('/api/v1/incidents')
      .set(authHeader(residentToken))
      .send({
        propertyLinkId: 999_999_999,
        type: 'agua',
        title: 'Vínculo inexistente',
        description: 'Descripción',
        occurredAt: PAST_DATE,
      })
      .expect(404);

    const residentList = await http()
      .get('/api/v1/incidents')
      .query({ search: suffix })
      .set(authHeader(residentToken))
      .expect(200);
    expect(residentList.body.data.meta.total).toBe(1);
    expect(residentList.body.data.items[0].id).toBe(incidentResident.id);

    const securityList = await http()
      .get('/api/v1/incidents')
      .query({ search: suffix })
      .set(authHeader(securityToken))
      .expect(200);
    expect(securityList.body.data.meta.total).toBe(1);
    expect(securityList.body.data.items[0].id).toBe(incidentSecurity.id);

    const staffList = await http()
      .get('/api/v1/incidents')
      .query({ search: suffix, limit: 100 })
      .set(authHeader(staffToken))
      .expect(200);
    expect(staffList.body.data.meta.total).toBe(2);

    const priorityFilter = await http()
      .get('/api/v1/incidents')
      .query({ search: suffix, priority: 'MEDIUM', type: 'seguridad', limit: 100 })
      .set(authHeader(staffToken))
      .expect(200);
    expect(priorityFilter.body.data.meta.total).toBe(1);
    expect(priorityFilter.body.data.items[0].id).toBe(incidentSecurity.id);

    await http()
      .get(`/api/v1/incidents/${incidentResident.id}`)
      .set(authHeader(securityToken))
      .expect(404);
    await http()
      .get(`/api/v1/incidents/${incidentSecurity.id}`)
      .set(authHeader(residentToken))
      .expect(404);

    await http()
      .patch(`/api/v1/incidents/${incidentResident.id}/status`)
      .set(authHeader(residentToken))
      .send({ status: 'IN_PROGRESS' })
      .expect(403);
    await http()
      .patch(`/api/v1/incidents/${incidentResident.id}/status`)
      .set(authHeader(securityToken))
      .send({ status: 'IN_PROGRESS' })
      .expect(403);
    await http()
      .post(`/api/v1/incidents/${incidentResident.id}/updates`)
      .set(authHeader(residentToken))
      .send({ message: 'Intento de seguimiento propio' })
      .expect(403);
    await http()
      .post(`/api/v1/incidents/${incidentResident.id}/updates`)
      .set(authHeader(securityToken))
      .send({ message: 'Intento de seguimiento de seguridad' })
      .expect(403);

    // Evidencias: solo archivos propios e incidencias accesibles.
    const attached = await http()
      .post(`/api/v1/incidents/${incidentResident.id}/attachments`)
      .set(authHeader(residentToken))
      .send({ fileId: uploadResident1 })
      .expect(201);
    expect(attached.body.data.attachments).toEqual([
      expect.objectContaining({
        fileId: uploadResident1,
        originalName: 'fuga-1.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 2048,
      }),
    ]);
    await http()
      .post(`/api/v1/incidents/${incidentResident.id}/attachments`)
      .set(authHeader(residentToken))
      .send({ fileId: uploadResident1 })
      .expect(409);
    await http()
      .post(`/api/v1/incidents/${incidentResident.id}/attachments`)
      .set(authHeader(residentToken))
      .send({ fileId: uploadAdmin })
      .expect(403);
    await http()
      .post(`/api/v1/incidents/${incidentResident.id}/attachments`)
      .set(authHeader(residentToken))
      .send({ fileId: 999_999_999 })
      .expect(404);
    await http()
      .post(`/api/v1/incidents/${incidentResident.id}/attachments`)
      .set(authHeader(securityToken))
      .send({ fileId: uploadResident1 })
      .expect(404);
    await http()
      .post(`/api/v1/incidents/${incidentResident.id}/attachments`)
      .set(authHeader(adminToken))
      .send({ fileId: uploadAdmin })
      .expect(201);
    await http()
      .post(`/api/v1/incidents/${incidentResident.id}/attachments`)
      .set(authHeader(staffToken))
      .send({ fileId: uploadAdmin })
      .expect(403);

    // Cambio de estado con asignación y seguimiento.
    const inProgress = await http()
      .patch(`/api/v1/incidents/${incidentResident.id}/status`)
      .set(authHeader(staffToken))
      .send({ status: 'IN_PROGRESS', assignedToUserId: staffId, message: 'Cuadrilla asignada.' })
      .expect(200);
    expect(inProgress.body.data).toMatchObject({
      status: 'IN_PROGRESS',
      assignedToUserId: staffId,
      assignedTo: { id: staffId, firstName: 'Personal', lastName: 'Demo' },
      resolvedAt: null,
    });
    expect(inProgress.body.data.updates).toHaveLength(1);
    expect(inProgress.body.data.updates[0]).toMatchObject({
      message: 'Cuadrilla asignada.',
      status: 'IN_PROGRESS',
      authorUserId: staffId,
      author: { id: staffId, firstName: 'Personal', lastName: 'Demo' },
    });

    await http()
      .patch(`/api/v1/incidents/${incidentResident.id}/status`)
      .set(authHeader(staffToken))
      .send({ status: 'IN_PROGRESS', assignedToUserId: 999_999_999 })
      .expect(404);
    await http()
      .patch(`/api/v1/incidents/${incidentResident.id}/status`)
      .set(authHeader(staffToken))
      .send({})
      .expect(400);
    await http()
      .patch(`/api/v1/incidents/${incidentResident.id}/status`)
      .set(authHeader(staffToken))
      .send({ status: 'INVALIDO' })
      .expect(400);

    const pending = await http()
      .patch(`/api/v1/incidents/${incidentResident.id}/status`)
      .set(authHeader(staffToken))
      .send({ status: 'PENDING', assignedToUserId: null })
      .expect(200);
    expect(pending.body.data).toMatchObject({
      status: 'PENDING',
      assignedToUserId: null,
      assignedTo: null,
      resolvedAt: null,
    });
    expect(pending.body.data.updates).toHaveLength(2);
    expect(pending.body.data.updates[1]).toMatchObject({
      message: 'Estado actualizado a PENDING.',
      status: 'PENDING',
      authorUserId: staffId,
    });

    // Seguimiento con resolución y reapertura.
    const resolved = await http()
      .post(`/api/v1/incidents/${incidentResident.id}/updates`)
      .set(authHeader(staffToken))
      .send({ message: 'Se reparó la tubería.', status: 'RESOLVED' })
      .expect(201);
    expect(resolved.body.data.status).toBe('RESOLVED');
    expect(resolved.body.data.resolvedAt).toBeTruthy();
    expect(resolved.body.data.updates).toHaveLength(3);
    expect(resolved.body.data.updates[2]).toMatchObject({
      message: 'Se reparó la tubería.',
      status: 'RESOLVED',
      authorUserId: staffId,
    });

    const noteOnly = await http()
      .post(`/api/v1/incidents/${incidentResident.id}/updates`)
      .set(authHeader(staffToken))
      .send({ message: 'Se verificó el funcionamiento.' })
      .expect(201);
    expect(noteOnly.body.data.status).toBe('RESOLVED');
    expect(noteOnly.body.data.updates).toHaveLength(4);

    const reopened = await http()
      .patch(`/api/v1/incidents/${incidentResident.id}/status`)
      .set(authHeader(staffToken))
      .send({ status: 'IN_PROGRESS' })
      .expect(200);
    expect(reopened.body.data.status).toBe('IN_PROGRESS');
    expect(reopened.body.data.resolvedAt).toBeNull();
    expect(reopened.body.data.updates).toHaveLength(5);

    const closed = await http()
      .patch(`/api/v1/incidents/${incidentResident.id}/status`)
      .set(authHeader(staffToken))
      .send({ status: 'CLOSED' })
      .expect(200);
    expect(closed.body.data.status).toBe('CLOSED');
    expect(closed.body.data.resolvedAt).toBeTruthy();
    expect(closed.body.data.attachments).toHaveLength(2);

    await http()
      .post(`/api/v1/incidents/${incidentResident.id}/attachments`)
      .set(authHeader(residentToken))
      .send({ fileId: uploadResident2 })
      .expect(400);

    const closedFilter = await http()
      .get('/api/v1/incidents')
      .query({ status: 'CLOSED', priority: 'HIGH', type: 'agua', search: suffix })
      .set(authHeader(staffToken))
      .expect(200);
    expect(closedFilter.body.data.meta.total).toBe(1);
    expect(closedFilter.body.data.items[0].id).toBe(incidentResident.id);

    const pageOne = await http()
      .get('/api/v1/incidents')
      .query({ search: suffix, limit: 1, page: 1 })
      .set(authHeader(staffToken))
      .expect(200);
    const pageTwo = await http()
      .get('/api/v1/incidents')
      .query({ search: suffix, limit: 1, page: 2 })
      .set(authHeader(staffToken))
      .expect(200);
    expect(pageOne.body.data.meta).toMatchObject({ page: 1, limit: 1, total: 2 });
    expect(pageTwo.body.data.items).toHaveLength(1);
    expect(pageTwo.body.data.items[0].id).not.toBe(pageOne.body.data.items[0].id);

    const detail = await http()
      .get(`/api/v1/incidents/${incidentResident.id}`)
      .set(authHeader(residentToken))
      .expect(200);
    expect(detail.body.data.attachments).toHaveLength(2);
    expect(detail.body.data.updates).toHaveLength(6);
    expect(JSON.stringify(detail.body)).not.toContain('passwordHash');

    await http()
      .get('/api/v1/incidents/abc')
      .set(authHeader(staffToken))
      .expect(400);
    await http()
      .get('/api/v1/incidents/999999999')
      .set(authHeader(staffToken))
      .expect(404);

    const audits = await dataSource.query<Array<{ action: string }>>(
      "SELECT action FROM audit_logs WHERE id > ? AND module = 'incidents'",
      [maxAuditId],
    );
    const actions = audits.map((row) => row.action);
    expect(actions).toEqual(
      expect.arrayContaining([
        'INCIDENT_CREATED',
        'INCIDENT_STATUS_UPDATED',
        'INCIDENT_ASSIGNED',
        'INCIDENT_UPDATE_ADDED',
        'INCIDENT_ATTACHMENT_ADDED',
      ]),
    );
  });
});
