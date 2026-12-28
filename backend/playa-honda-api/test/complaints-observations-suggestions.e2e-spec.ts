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
const TEMP_EMAIL_PATTERN = 'e2e.cases.%@example.test';

function decodeJwt(token: string): JwtPayload {
  const segment = token.split('.')[1] ?? '';
  return JSON.parse(Buffer.from(segment, 'base64url').toString('utf8')) as JwtPayload;
}

function authHeader(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

describe('Reclamos, observaciones y recomendaciones (e2e)', () => {
  let app: NestExpressApplication;
  let dataSource: DataSource;
  let originalDatabase: OriginalDatabaseService;

  const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const residentEmail = `e2e.cases.resident.${suffix}@example.test`;
  const trackedSessionIds = new Set<string>();
  const createdComplaintIds = new Set<number>();
  const createdObservationIds = new Set<number>();
  const createdSuggestionIds = new Set<number>();
  const createdUploadIds = new Set<number>();

  let adminToken = '';
  let adminId = 0;
  let staffToken = '';
  let staffId = 0;
  let residentToken = '';
  let residentSeedToken = '';
  let securityToken = '';
  let residentUserId = 0;
  let residentSeedId = 0;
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
    await dataSource.query(`DELETE FROM complaints WHERE user_id IN (${placeholders})`, ids);
    await dataSource.query(`DELETE FROM observations WHERE user_id IN (${placeholders})`, ids);
    await dataSource.query(`DELETE FROM suggestions WHERE user_id IN (${placeholders})`, ids);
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
      throw new Error('No hay una propiedad activa libre para la prueba e2e de casos.');
    }
    samplePropertyCode = sample.codigo;

    const passwordHash = await argon2.hash(DEMO_PASSWORD, { type: argon2.argon2id });
    await dataSource.query(
      `INSERT INTO users
         (role_id, first_name, last_name, dni, email, phone, password_hash, status,
          last_login_at, created_at, updated_at)
       VALUES (?, 'Prueba', 'E2E Casos', ?, ?, NULL, ?, 'ACTIVE', NULL, NOW(), NOW())`,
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

    const residentLogin = await login(residentEmail);
    residentToken = String(residentLogin.token);

    const seedLogin = await login('residente@playahonda.test');
    residentSeedToken = String(seedLogin.token);
    residentSeedId = Number(seedLogin.user.id);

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
      `cases-${suffix}-fuga1.jpg`,
    );
    uploadResident2 = await createUpload(
      residentUserId,
      'luminaria-2.jpg',
      `cases-${suffix}-luz2.jpg`,
    );
    uploadAdmin = await createUpload(adminId, 'evidencia-admin.jpg', `cases-${suffix}-admin.jpg`);
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.query('DELETE FROM audit_logs WHERE id > ?', [maxAuditId]);
      for (const id of createdComplaintIds) {
        await dataSource.query('DELETE FROM complaints WHERE id = ?', [id]);
      }
      for (const id of createdObservationIds) {
        await dataSource.query('DELETE FROM observations WHERE id = ?', [id]);
      }
      for (const id of createdSuggestionIds) {
        await dataSource.query('DELETE FROM suggestions WHERE id = ?', [id]);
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

  it('gestiona reclamos propios, seguimiento, respuestas y evidencias', async () => {
    const created = await http()
      .post('/api/v1/complaints')
      .set(authHeader(residentToken))
      .send({
        propertyCode: samplePropertyCode,
        category: 'mantenimiento',
        subject: `Fuga ${suffix}`,
        description: 'Fuga de agua en el pasillo del bloque A.',
      })
      .expect(201);
    expect(created.body.data).toMatchObject({
      userId: residentUserId,
      user: { id: residentUserId, firstName: 'Prueba', lastName: 'E2E Casos' },
      propertyLinkId: residentLinkId,
      propertyCode: samplePropertyCode,
      category: 'mantenimiento',
      subject: `Fuga ${suffix}`,
      status: 'REGISTERED',
      assignedToUserId: null,
      assignedTo: null,
      adminResponse: null,
      respondedByUserId: null,
      respondedBy: null,
      respondedAt: null,
      attachments: [],
      updates: [],
    });
    const complaintResident = created.body.data as { id: number };
    createdComplaintIds.add(complaintResident.id);
    expect(JSON.stringify(created.body)).not.toContain('passwordHash');

    const seedComplaint = await http()
      .post('/api/v1/complaints')
      .set(authHeader(residentSeedToken))
      .send({
        category: 'seguridad',
        subject: `Ruido ${suffix}`,
        description: 'Ruido en la zona común durante la madrugada.',
      })
      .expect(201);
    expect(seedComplaint.body.data).toMatchObject({
      userId: residentSeedId,
      propertyLinkId: null,
      propertyCode: null,
      status: 'REGISTERED',
    });
    const complaintSeed = seedComplaint.body.data as { id: number };
    createdComplaintIds.add(complaintSeed.id);

    await http()
      .post('/api/v1/complaints')
      .set(authHeader(residentToken))
      .send({ subject: 'Sin categoría', description: 'Descripción' })
      .expect(400);
    await http()
      .post('/api/v1/complaints')
      .set(authHeader(residentToken))
      .send({
        propertyCode: 'NO-EXISTE-999',
        category: 'mantenimiento',
        subject: 'Propiedad ajena',
        description: 'Descripción',
      })
      .expect(403);
    await http()
      .post('/api/v1/complaints')
      .set(authHeader(residentToken))
      .send({
        propertyLinkId: 999_999_999,
        category: 'mantenimiento',
        subject: 'Vínculo inexistente',
        description: 'Descripción',
      })
      .expect(404);
    await http()
      .post('/api/v1/complaints')
      .set(authHeader(staffToken))
      .send({ category: 'mantenimiento', subject: 'Staff', description: 'Sin permiso de creación' })
      .expect(403);
    await http()
      .post('/api/v1/complaints')
      .set(authHeader(securityToken))
      .send({ category: 'mantenimiento', subject: 'Seguridad', description: 'Sin permiso' })
      .expect(403);

    const ownList = await http()
      .get('/api/v1/complaints')
      .query({ search: suffix })
      .set(authHeader(residentToken))
      .expect(200);
    expect(ownList.body.data.meta.total).toBe(1);
    expect(ownList.body.data.items[0].id).toBe(complaintResident.id);

    const seedList = await http()
      .get('/api/v1/complaints')
      .query({ search: suffix })
      .set(authHeader(residentSeedToken))
      .expect(200);
    expect(seedList.body.data.meta.total).toBe(1);
    expect(seedList.body.data.items[0].id).toBe(complaintSeed.id);

    const staffList = await http()
      .get('/api/v1/complaints')
      .query({ search: suffix, limit: 100 })
      .set(authHeader(staffToken))
      .expect(200);
    expect(staffList.body.data.meta.total).toBe(2);

    await http()
      .get(`/api/v1/complaints/${complaintResident.id}`)
      .set(authHeader(residentSeedToken))
      .expect(404);
    await http()
      .get(`/api/v1/complaints/${complaintSeed.id}`)
      .set(authHeader(residentToken))
      .expect(404);

    await http()
      .patch(`/api/v1/complaints/${complaintResident.id}`)
      .set(authHeader(residentToken))
      .send({ status: 'IN_PROGRESS' })
      .expect(403);
    await http()
      .post(`/api/v1/complaints/${complaintResident.id}/updates`)
      .set(authHeader(residentToken))
      .send({ message: 'Intento de seguimiento propio' })
      .expect(403);

    const responded = await http()
      .patch(`/api/v1/complaints/${complaintResident.id}`)
      .set(authHeader(staffToken))
      .send({
        status: 'UNDER_REVIEW',
        assignedToUserId: staffId,
        adminResponse: 'Revisaremos la fuga esta semana.',
      })
      .expect(200);
    expect(responded.body.data).toMatchObject({
      status: 'UNDER_REVIEW',
      assignedToUserId: staffId,
      assignedTo: { id: staffId, firstName: 'Personal', lastName: 'Demo' },
      adminResponse: 'Revisaremos la fuga esta semana.',
      respondedByUserId: staffId,
      respondedBy: { id: staffId, firstName: 'Personal', lastName: 'Demo' },
    });
    expect(responded.body.data.respondedAt).toBeTruthy();
    expect(responded.body.data.updates).toHaveLength(1);
    expect(responded.body.data.updates[0]).toMatchObject({
      message: 'Revisaremos la fuga esta semana.',
      status: 'UNDER_REVIEW',
      authorUserId: staffId,
    });

    await http()
      .patch(`/api/v1/complaints/${complaintResident.id}`)
      .set(authHeader(staffToken))
      .send({ assignedToUserId: 999_999_999 })
      .expect(404);
    await http()
      .patch(`/api/v1/complaints/${complaintResident.id}`)
      .set(authHeader(staffToken))
      .send({})
      .expect(400);

    const cleared = await http()
      .patch(`/api/v1/complaints/${complaintResident.id}`)
      .set(authHeader(staffToken))
      .send({ adminResponse: null })
      .expect(200);
    expect(cleared.body.data).toMatchObject({
      adminResponse: null,
      respondedByUserId: null,
      respondedAt: null,
    });
    expect(cleared.body.data.updates).toHaveLength(1);

    // Evidencias: solo archivos propios y reclamos accesibles.
    const attached = await http()
      .post(`/api/v1/complaints/${complaintResident.id}/attachments`)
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
      .post(`/api/v1/complaints/${complaintResident.id}/attachments`)
      .set(authHeader(residentToken))
      .send({ fileId: uploadResident1 })
      .expect(409);
    await http()
      .post(`/api/v1/complaints/${complaintResident.id}/attachments`)
      .set(authHeader(residentToken))
      .send({ fileId: uploadAdmin })
      .expect(403);
    await http()
      .post(`/api/v1/complaints/${complaintResident.id}/attachments`)
      .set(authHeader(residentToken))
      .send({ fileId: 999_999_999 })
      .expect(404);
    await http()
      .post(`/api/v1/complaints/${complaintResident.id}/attachments`)
      .set(authHeader(residentSeedToken))
      .send({ fileId: uploadResident1 })
      .expect(404);
    await http()
      .post(`/api/v1/complaints/${complaintResident.id}/attachments`)
      .set(authHeader(adminToken))
      .send({ fileId: uploadAdmin })
      .expect(201);
    await http()
      .post(`/api/v1/complaints/${complaintResident.id}/attachments`)
      .set(authHeader(staffToken))
      .send({ fileId: uploadAdmin })
      .expect(403);

    // Seguimiento adicional y cierre.
    await http()
      .patch(`/api/v1/complaints/${complaintResident.id}`)
      .set(authHeader(staffToken))
      .send({ status: 'IN_PROGRESS' })
      .expect(200);
    const followUp = await http()
      .post(`/api/v1/complaints/${complaintResident.id}/updates`)
      .set(authHeader(staffToken))
      .send({ message: 'Se programó la reparación para el viernes.', status: 'RESOLVED' })
      .expect(201);
    expect(followUp.body.data.status).toBe('RESOLVED');
    expect(followUp.body.data.updates).toHaveLength(2);
    expect(followUp.body.data.updates[1]).toMatchObject({
      message: 'Se programó la reparación para el viernes.',
      status: 'RESOLVED',
      authorUserId: staffId,
    });
    expect(followUp.body.data.attachments).toHaveLength(2);

    await http()
      .patch(`/api/v1/complaints/${complaintResident.id}`)
      .set(authHeader(staffToken))
      .send({ status: 'CLOSED' })
      .expect(200);
    await http()
      .post(`/api/v1/complaints/${complaintResident.id}/attachments`)
      .set(authHeader(residentToken))
      .send({ fileId: uploadResident2 })
      .expect(400);

    const closedFilter = await http()
      .get('/api/v1/complaints')
      .query({ status: 'CLOSED', category: 'mantenimiento', search: suffix })
      .set(authHeader(staffToken))
      .expect(200);
    expect(closedFilter.body.data.meta.total).toBe(1);
    expect(closedFilter.body.data.items[0].id).toBe(complaintResident.id);

    const detail = await http()
      .get(`/api/v1/complaints/${complaintResident.id}`)
      .set(authHeader(residentToken))
      .expect(200);
    expect(detail.body.data.attachments).toHaveLength(2);
    expect(JSON.stringify(detail.body)).not.toContain('passwordHash');

    await http()
      .get('/api/v1/complaints')
      .set(authHeader(securityToken))
      .expect(403);
    await http()
      .get('/api/v1/complaints/abc')
      .set(authHeader(staffToken))
      .expect(400);
    await http()
      .get('/api/v1/complaints/999999999')
      .set(authHeader(staffToken))
      .expect(404);
  });

  it('gestiona observaciones, historial, seguimiento y evidencias', async () => {
    const created = await http()
      .post('/api/v1/observations')
      .set(authHeader(residentToken))
      .send({
        propertyCode: samplePropertyCode,
        category: 'areas_comunes',
        description: `Luminaria apagada ${suffix} en la zona de parrillas.`,
        location: 'Zona de parrillas',
      })
      .expect(201);
    expect(created.body.data).toMatchObject({
      userId: residentUserId,
      propertyLinkId: residentLinkId,
      propertyCode: samplePropertyCode,
      category: 'areas_comunes',
      location: 'Zona de parrillas',
      status: 'REGISTERED',
      attachments: [],
      updates: [],
    });
    const observationResident = created.body.data as { id: number };
    createdObservationIds.add(observationResident.id);

    const seedObservation = await http()
      .post('/api/v1/observations')
      .set(authHeader(residentSeedToken))
      .send({
        category: 'limpieza',
        description: `Basura acumulada ${suffix} en el pasaje.`,
      })
      .expect(201);
    expect(seedObservation.body.data).toMatchObject({
      userId: residentSeedId,
      propertyLinkId: null,
      location: null,
      status: 'REGISTERED',
    });
    const observationSeed = seedObservation.body.data as { id: number };
    createdObservationIds.add(observationSeed.id);

    await http()
      .post('/api/v1/observations')
      .set(authHeader(residentToken))
      .send({ category: 'limpieza' })
      .expect(400);
    await http()
      .post('/api/v1/observations')
      .set(authHeader(residentToken))
      .send({ category: 'x'.repeat(81), description: 'Descripción' })
      .expect(400);
    await http()
      .post('/api/v1/observations')
      .set(authHeader(residentToken))
      .send({
        propertyCode: 'NO-EXISTE-999',
        category: 'limpieza',
        description: 'Propiedad ajena',
      })
      .expect(403);
    await http()
      .post('/api/v1/observations')
      .set(authHeader(staffToken))
      .send({ category: 'limpieza', description: 'Staff sin permiso de creación' })
      .expect(403);
    await http()
      .post('/api/v1/observations')
      .set(authHeader(securityToken))
      .send({ category: 'limpieza', description: 'Seguridad sin permiso' })
      .expect(403);

    const ownList = await http()
      .get('/api/v1/observations')
      .query({ search: suffix })
      .set(authHeader(residentToken))
      .expect(200);
    expect(ownList.body.data.meta.total).toBe(1);
    expect(ownList.body.data.items[0].id).toBe(observationResident.id);

    const seedList = await http()
      .get('/api/v1/observations')
      .query({ search: suffix })
      .set(authHeader(residentSeedToken))
      .expect(200);
    expect(seedList.body.data.meta.total).toBe(1);
    expect(seedList.body.data.items[0].id).toBe(observationSeed.id);

    await http()
      .get(`/api/v1/observations/${observationResident.id}`)
      .set(authHeader(residentSeedToken))
      .expect(404);
    await http()
      .patch(`/api/v1/observations/${observationResident.id}`)
      .set(authHeader(residentToken))
      .send({ status: 'RESOLVED' })
      .expect(403);
    await http()
      .post(`/api/v1/observations/${observationResident.id}/updates`)
      .set(authHeader(residentToken))
      .send({ message: 'Intento de seguimiento propio' })
      .expect(403);

    const attached = await http()
      .post(`/api/v1/observations/${observationResident.id}/attachments`)
      .set(authHeader(residentToken))
      .send({ fileId: uploadResident2 })
      .expect(201);
    expect(attached.body.data.attachments).toEqual([
      expect.objectContaining({ fileId: uploadResident2, originalName: 'luminaria-2.jpg' }),
    ]);
    await http()
      .post(`/api/v1/observations/${observationResident.id}/attachments`)
      .set(authHeader(residentToken))
      .send({ fileId: uploadResident2 })
      .expect(409);
    await http()
      .post(`/api/v1/observations/${observationResident.id}/attachments`)
      .set(authHeader(residentToken))
      .send({ fileId: uploadAdmin })
      .expect(403);
    await http()
      .post(`/api/v1/observations/${observationResident.id}/attachments`)
      .set(authHeader(residentSeedToken))
      .send({ fileId: uploadResident2 })
      .expect(404);
    await http()
      .post(`/api/v1/observations/${observationResident.id}/attachments`)
      .set(authHeader(adminToken))
      .send({ fileId: uploadAdmin })
      .expect(201);

    await http()
      .patch(`/api/v1/observations/${observationResident.id}`)
      .set(authHeader(staffToken))
      .send({ status: 'UNDER_REVIEW' })
      .expect(200);
    await http()
      .patch(`/api/v1/observations/${observationResident.id}`)
      .set(authHeader(staffToken))
      .send({})
      .expect(400);
    await http()
      .patch(`/api/v1/observations/${observationResident.id}`)
      .set(authHeader(staffToken))
      .send({ status: 'INVALIDO' })
      .expect(400);

    const followUp = await http()
      .post(`/api/v1/observations/${observationResident.id}/updates`)
      .set(authHeader(staffToken))
      .send({ message: 'Se reemplazó la luminaria.', status: 'RESOLVED' })
      .expect(201);
    expect(followUp.body.data.status).toBe('RESOLVED');
    expect(followUp.body.data.updates).toHaveLength(1);
    expect(followUp.body.data.updates[0]).toMatchObject({
      message: 'Se reemplazó la luminaria.',
      status: 'RESOLVED',
      authorUserId: staffId,
      author: { id: staffId, firstName: 'Personal', lastName: 'Demo' },
    });
    expect(followUp.body.data.attachments).toHaveLength(2);

    await http()
      .patch(`/api/v1/observations/${observationResident.id}`)
      .set(authHeader(staffToken))
      .send({ status: 'CLOSED' })
      .expect(200);
    await http()
      .post(`/api/v1/observations/${observationResident.id}/attachments`)
      .set(authHeader(residentToken))
      .send({ fileId: uploadResident1 })
      .expect(400);

    const closedFilter = await http()
      .get('/api/v1/observations')
      .query({ status: 'CLOSED', category: 'areas_comunes', search: suffix })
      .set(authHeader(staffToken))
      .expect(200);
    expect(closedFilter.body.data.meta.total).toBe(1);
    expect(closedFilter.body.data.items[0].id).toBe(observationResident.id);

    const detail = await http()
      .get(`/api/v1/observations/${observationResident.id}`)
      .set(authHeader(residentToken))
      .expect(200);
    expect(detail.body.data.attachments).toHaveLength(2);
    expect(detail.body.data.updates).toHaveLength(1);
    expect(JSON.stringify(detail.body)).not.toContain('passwordHash');

    await http()
      .get('/api/v1/observations')
      .set(authHeader(securityToken))
      .expect(403);
    await http()
      .get('/api/v1/observations/abc')
      .set(authHeader(staffToken))
      .expect(400);
    await http()
      .get('/api/v1/observations/999999999')
      .set(authHeader(staffToken))
      .expect(404);
  });

  it('gestiona recomendaciones propias, respuestas administrativas y filtros', async () => {
    const created = await http()
      .post('/api/v1/suggestions')
      .set(authHeader(residentToken))
      .send({
        propertyCode: samplePropertyCode,
        category: 'areas_comunes',
        subject: `Bancas ${suffix}`,
        description: 'Sugiero instalar bancas con sombra en la zona de playa.',
      })
      .expect(201);
    expect(created.body.data).toMatchObject({
      userId: residentUserId,
      user: { id: residentUserId, firstName: 'Prueba', lastName: 'E2E Casos' },
      propertyLinkId: residentLinkId,
      propertyCode: samplePropertyCode,
      category: 'areas_comunes',
      subject: `Bancas ${suffix}`,
      status: 'REGISTERED',
      adminResponse: null,
      respondedByUserId: null,
      respondedBy: null,
      respondedAt: null,
    });
    const suggestionResident = created.body.data as { id: number };
    createdSuggestionIds.add(suggestionResident.id);

    const seedSuggestion = await http()
      .post('/api/v1/suggestions')
      .set(authHeader(residentSeedToken))
      .send({
        category: 'limpieza',
        subject: `Reciclaje ${suffix}`,
        description: 'Ampliar los puntos de reciclaje en la zona sur.',
      })
      .expect(201);
    expect(seedSuggestion.body.data).toMatchObject({
      userId: residentSeedId,
      propertyLinkId: null,
      propertyCode: null,
      status: 'REGISTERED',
    });
    const suggestionSeed = seedSuggestion.body.data as { id: number };
    createdSuggestionIds.add(suggestionSeed.id);

    await http()
      .post('/api/v1/suggestions')
      .set(authHeader(residentToken))
      .send({ category: 'limpieza', description: 'Sin asunto' })
      .expect(400);
    await http()
      .post('/api/v1/suggestions')
      .set(authHeader(residentToken))
      .send({ subject: 'Sin categoría', description: 'Descripción' })
      .expect(400);
    await http()
      .post('/api/v1/suggestions')
      .set(authHeader(residentToken))
      .send({
        propertyCode: 'NO-EXISTE-999',
        category: 'limpieza',
        subject: 'Propiedad ajena',
        description: 'Descripción',
      })
      .expect(403);
    await http()
      .post('/api/v1/suggestions')
      .set(authHeader(staffToken))
      .send({ category: 'limpieza', subject: 'Staff', description: 'Sin permiso de creación' })
      .expect(403);
    await http()
      .post('/api/v1/suggestions')
      .set(authHeader(securityToken))
      .send({ category: 'limpieza', subject: 'Seguridad', description: 'Sin permiso' })
      .expect(403);

    const ownList = await http()
      .get('/api/v1/suggestions')
      .query({ search: suffix })
      .set(authHeader(residentToken))
      .expect(200);
    expect(ownList.body.data.meta.total).toBe(1);
    expect(ownList.body.data.items[0].id).toBe(suggestionResident.id);

    const seedList = await http()
      .get('/api/v1/suggestions')
      .query({ search: suffix })
      .set(authHeader(residentSeedToken))
      .expect(200);
    expect(seedList.body.data.meta.total).toBe(1);
    expect(seedList.body.data.items[0].id).toBe(suggestionSeed.id);

    const staffList = await http()
      .get('/api/v1/suggestions')
      .query({ search: suffix, limit: 100 })
      .set(authHeader(staffToken))
      .expect(200);
    expect(staffList.body.data.meta.total).toBe(2);

    await http()
      .get(`/api/v1/suggestions/${suggestionResident.id}`)
      .set(authHeader(residentSeedToken))
      .expect(404);
    await http()
      .patch(`/api/v1/suggestions/${suggestionResident.id}`)
      .set(authHeader(residentToken))
      .send({ adminResponse: 'Intento de respuesta propia' })
      .expect(403);

    const responded = await http()
      .patch(`/api/v1/suggestions/${suggestionResident.id}`)
      .set(authHeader(staffToken))
      .send({ adminResponse: 'La administración evaluará la propuesta.' })
      .expect(200);
    expect(responded.body.data).toMatchObject({
      status: 'RESPONDED',
      adminResponse: 'La administración evaluará la propuesta.',
      respondedByUserId: staffId,
      respondedBy: { id: staffId, firstName: 'Personal', lastName: 'Demo' },
    });
    expect(responded.body.data.respondedAt).toBeTruthy();

    const residentDetail = await http()
      .get(`/api/v1/suggestions/${suggestionResident.id}`)
      .set(authHeader(residentToken))
      .expect(200);
    expect(residentDetail.body.data.adminResponse).toBe(
      'La administración evaluará la propuesta.',
    );
    expect(JSON.stringify(residentDetail.body)).not.toContain('passwordHash');

    const statusUpdated = await http()
      .patch(`/api/v1/suggestions/${suggestionResident.id}`)
      .set(authHeader(staffToken))
      .send({ status: 'CLOSED' })
      .expect(200);
    expect(statusUpdated.body.data).toMatchObject({
      status: 'CLOSED',
      adminResponse: 'La administración evaluará la propuesta.',
    });

    const cleared = await http()
      .patch(`/api/v1/suggestions/${suggestionResident.id}`)
      .set(authHeader(staffToken))
      .send({ adminResponse: null })
      .expect(200);
    expect(cleared.body.data).toMatchObject({
      status: 'CLOSED',
      adminResponse: null,
      respondedByUserId: null,
      respondedAt: null,
    });

    await http()
      .patch(`/api/v1/suggestions/${suggestionSeed.id}`)
      .set(authHeader(staffToken))
      .send({ status: 'UNDER_REVIEW' })
      .expect(200);
    await http()
      .patch(`/api/v1/suggestions/${suggestionResident.id}`)
      .set(authHeader(staffToken))
      .send({})
      .expect(400);
    await http()
      .patch(`/api/v1/suggestions/${suggestionResident.id}`)
      .set(authHeader(staffToken))
      .send({ status: 'INVALIDO' })
      .expect(400);

    const closedFilter = await http()
      .get('/api/v1/suggestions')
      .query({ status: 'CLOSED', category: 'areas_comunes', search: suffix })
      .set(authHeader(staffToken))
      .expect(200);
    expect(closedFilter.body.data.meta.total).toBe(1);
    expect(closedFilter.body.data.items[0].id).toBe(suggestionResident.id);

    const residentClosed = await http()
      .get('/api/v1/suggestions')
      .query({ status: 'CLOSED', search: suffix })
      .set(authHeader(residentToken))
      .expect(200);
    expect(residentClosed.body.data.meta.total).toBe(1);
    expect(residentClosed.body.data.items[0].id).toBe(suggestionResident.id);

    const pageOne = await http()
      .get('/api/v1/suggestions')
      .query({ search: suffix, limit: 1, page: 1 })
      .set(authHeader(staffToken))
      .expect(200);
    const pageTwo = await http()
      .get('/api/v1/suggestions')
      .query({ search: suffix, limit: 1, page: 2 })
      .set(authHeader(staffToken))
      .expect(200);
    expect(pageOne.body.data.meta).toMatchObject({ page: 1, limit: 1, total: 2 });
    expect(pageTwo.body.data.items).toHaveLength(1);
    expect(pageTwo.body.data.items[0].id).not.toBe(pageOne.body.data.items[0].id);

    await http()
      .get('/api/v1/suggestions')
      .set(authHeader(securityToken))
      .expect(403);
    await http()
      .get('/api/v1/suggestions/abc')
      .set(authHeader(staffToken))
      .expect(400);
    await http()
      .get('/api/v1/suggestions/999999999')
      .set(authHeader(staffToken))
      .expect(404);

    const audits = await dataSource.query<Array<{ action: string }>>(
      "SELECT action FROM audit_logs WHERE id > ? AND module IN ('complaints', 'observations', 'suggestions')",
      [maxAuditId],
    );
    const actions = audits.map((row) => row.action);
    expect(actions).toEqual(
      expect.arrayContaining([
        'COMPLAINT_CREATED',
        'COMPLAINT_UPDATED',
        'COMPLAINT_RESPONDED',
        'COMPLAINT_UPDATE_ADDED',
        'COMPLAINT_ATTACHMENT_ADDED',
        'OBSERVATION_CREATED',
        'OBSERVATION_UPDATED',
        'OBSERVATION_UPDATE_ADDED',
        'OBSERVATION_ATTACHMENT_ADDED',
        'SUGGESTION_CREATED',
        'SUGGESTION_UPDATED',
        'SUGGESTION_RESPONDED',
      ]),
    );
  });
});
