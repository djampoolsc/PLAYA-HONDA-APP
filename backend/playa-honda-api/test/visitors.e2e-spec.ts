import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import argon2 from 'argon2';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { todayKey } from '../src/common/utils/date-period.js';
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
const TEMP_EMAIL_PATTERN = 'e2e.visitors.%@example.test';

function decodeJwt(token: string): JwtPayload {
  const segment = token.split('.')[1] ?? '';
  return JSON.parse(Buffer.from(segment, 'base64url').toString('utf8')) as JwtPayload;
}

function authHeader(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

function formatLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

describe('Invitados y validación QR (e2e)', () => {
  let app: NestExpressApplication;
  let dataSource: DataSource;
  let originalDatabase: OriginalDatabaseService;

  const suffix = `${Date.now()}_${Math.floor(Math.random() * 10_000)}`;
  const residentEmail = `e2e.visitors.resident.${suffix}@example.test`;
  const trackedSessionIds = new Set<string>();
  const createdVisitorIds = new Set<number>();

  let roleId = 0;
  let residentUserId = 0;
  let residentLinkId = 0;
  let securityUserId = 0;
  let residentToken = '';
  let adminToken = '';
  let securityToken = '';
  let staffToken = '';
  let maxAuditId = 0;
  let samplePropertyCode = '';

  let today = '';
  let tomorrow = '';
  let visitor1: Record<string, unknown> & { id: number; authorizationCode: string };
  let visitor2: Record<string, unknown> & { id: number; authorizationCode: string };
  let visitor3: Record<string, unknown> & { id: number; authorizationCode: string };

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
    await dataSource.query(
      `DELETE FROM visitors
        WHERE registered_by_user_id IN (${placeholders})
           OR property_link_id IN (SELECT id FROM property_links WHERE user_id IN (${placeholders}))`,
      [...ids, ...ids],
    );
    await dataSource.query(`DELETE FROM users WHERE id IN (${placeholders})`, ids);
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
    roleId = Number(roleRows[0]?.id ?? 0);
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
      throw new Error('No hay una propiedad activa libre para la prueba e2e de invitados.');
    }
    samplePropertyCode = sample.codigo;

    const passwordHash = await argon2.hash(DEMO_PASSWORD, { type: argon2.argon2id });
    await dataSource.query(
      `INSERT INTO users
         (role_id, first_name, last_name, dni, email, phone, password_hash, status,
          last_login_at, created_at, updated_at)
       VALUES (?, 'Prueba', 'E2E Invitados', ?, ?, NULL, ?, 'ACTIVE', NULL, NOW(), NOW())`,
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

    const residentLogin = await login(residentEmail);
    residentToken = String(residentLogin.token);

    const securityLogin = await login('seguridad@playahonda.test');
    securityToken = String(securityLogin.token);
    securityUserId = Number(securityLogin.user.id);

    const staffLogin = await login('staff@playahonda.test');
    staffToken = String(staffLogin.token);

    const linkResponse = await http()
      .post('/api/v1/properties/links')
      .set(authHeader(adminToken))
      .send({ userId: residentUserId, propertyCode: samplePropertyCode })
      .expect(201);
    residentLinkId = Number(linkResponse.body.data.id);

    const now = new Date();
    today = todayKey(now);
    tomorrow = formatLocalDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.query('DELETE FROM audit_logs WHERE id > ?', [maxAuditId]);
      for (const visitorId of createdVisitorIds) {
        await dataSource.query('DELETE FROM visitors WHERE id = ?', [visitorId]);
      }
      await cleanupTempUsers();
      for (const sessionId of trackedSessionIds) {
        await dataSource.query('DELETE FROM sessions WHERE id = ?', [sessionId]);
      }
    }
    await app?.close();
  });

  it('el residente registra un invitado pendiente y solo ve los suyos', async () => {
    const created = await http()
      .post('/api/v1/visitors')
      .set(authHeader(residentToken))
      .send({
        fullName: 'Rosa Delgado Paredes',
        documentType: 'DNI',
        documentNumber: '41258736',
        visitDate: today,
        estimatedEntryAt: `${today}T10:00:00.000Z`,
        estimatedExitAt: `${today}T12:00:00.000Z`,
        guestsCount: 2,
        observations: 'Visita familiar',
        propertyCode: samplePropertyCode,
      })
      .expect(201);

    expect(created.body.data).toMatchObject({
      propertyLinkId: residentLinkId,
      propertyCode: samplePropertyCode,
      registeredByUserId: residentUserId,
      validatedByUserId: null,
      fullName: 'Rosa Delgado Paredes',
      documentType: 'DNI',
      documentNumber: '41258736',
      visitDate: today,
      guestsCount: 2,
      observations: 'Visita familiar',
      status: 'PENDING',
      checkedInAt: null,
      checkedOutAt: null,
      cancelledAt: null,
    });
    expect(created.body.data.authorizationCode).toMatch(
      /^PH-VIS-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{12}$/,
    );
    visitor1 = created.body.data as typeof visitor1;
    createdVisitorIds.add(visitor1.id);

    // No se puede inyectar el estado desde el cuerpo.
    await http()
      .post('/api/v1/visitors')
      .set(authHeader(residentToken))
      .send({ fullName: 'Estado inyectado', visitDate: today, status: 'AUTHORIZED' })
      .expect(400);

    await http()
      .post('/api/v1/visitors')
      .set(authHeader(residentToken))
      .send({ fullName: 'Propiedad ajena', visitDate: today, propertyCode: 'NO-EXISTE-999' })
      .expect(403);

    await http()
      .post('/api/v1/visitors')
      .set(authHeader(residentToken))
      .send({ fullName: 'Fecha inválida', visitDate: '2026-02-30' })
      .expect(400);

    await http()
      .post('/api/v1/visitors')
      .set(authHeader(residentToken))
      .send({
        fullName: 'Horario inválido',
        visitDate: today,
        estimatedEntryAt: `${today}T12:00:00.000Z`,
        estimatedExitAt: `${today}T11:00:00.000Z`,
      })
      .expect(400);

    await http()
      .post('/api/v1/visitors')
      .set(authHeader(residentToken))
      .send({ fullName: 'Sin fecha' })
      .expect(400);

    const ownList = await http()
      .get('/api/v1/visitors')
      .set(authHeader(residentToken))
      .expect(200);
    expect(ownList.body.data.meta.total).toBe(1);
    expect(ownList.body.data.items[0]).toMatchObject({
      id: visitor1.id,
      propertyCode: samplePropertyCode,
      status: 'PENDING',
    });
    expect(JSON.stringify(ownList.body)).not.toContain('passwordHash');

    const ownDetail = await http()
      .get(`/api/v1/visitors/${visitor1.id}`)
      .set(authHeader(residentToken))
      .expect(200);
    expect(ownDetail.body.data.id).toBe(visitor1.id);

    // Seguridad registra un invitado ya autorizado, sin vínculo de propiedad.
    const securityCreated = await http()
      .post('/api/v1/visitors')
      .set(authHeader(securityToken))
      .send({ fullName: 'Invitado Porteria', visitDate: today, guestsCount: 1 })
      .expect(201);
    expect(securityCreated.body.data).toMatchObject({
      propertyLinkId: null,
      propertyCode: null,
      registeredByUserId: securityUserId,
      status: 'AUTHORIZED',
    });
    visitor3 = securityCreated.body.data as typeof visitor3;
    createdVisitorIds.add(visitor3.id);

    await http()
      .get(`/api/v1/visitors/${visitor3.id}`)
      .set(authHeader(residentToken))
      .expect(404);
    await http()
      .patch(`/api/v1/visitors/${visitor3.id}`)
      .set(authHeader(residentToken))
      .send({ observations: 'Intento ajeno' })
      .expect(404);
    await http()
      .post(`/api/v1/visitors/${visitor3.id}/cancel`)
      .set(authHeader(residentToken))
      .expect(404);

    // Personal no tiene visitors.create.
    await http()
      .post('/api/v1/visitors')
      .set(authHeader(staffToken))
      .send({ fullName: 'Sin permiso de creación', visitDate: today })
      .expect(403);

    await http().get('/api/v1/visitors').expect(401);
  });

  it('modifica, autoriza y rechaza invitados', async () => {
    const updated = await http()
      .patch(`/api/v1/visitors/${visitor1.id}`)
      .set(authHeader(residentToken))
      .send({ guestsCount: 3, observations: 'Visita actualizada' })
      .expect(200);
    expect(updated.body.data).toMatchObject({
      guestsCount: 3,
      observations: 'Visita actualizada',
      status: 'PENDING',
    });

    await http()
      .patch(`/api/v1/visitors/${visitor1.id}`)
      .set(authHeader(residentToken))
      .send({ status: 'AUTHORIZED' })
      .expect(403);

    await http()
      .patch(`/api/v1/visitors/${visitor1.id}`)
      .set(authHeader(residentToken))
      .send({
        estimatedEntryAt: `${today}T12:00:00.000Z`,
        estimatedExitAt: `${today}T11:00:00.000Z`,
      })
      .expect(400);

    await http()
      .patch(`/api/v1/visitors/${visitor1.id}`)
      .set(authHeader(residentToken))
      .send({})
      .expect(400);

    await http()
      .patch(`/api/v1/visitors/${visitor1.id}`)
      .set(authHeader(securityToken))
      .send({ status: 'CANCELLED' })
      .expect(400);

    const authorized = await http()
      .patch(`/api/v1/visitors/${visitor1.id}`)
      .set(authHeader(securityToken))
      .send({ status: 'AUTHORIZED' })
      .expect(200);
    expect(authorized.body.data).toMatchObject({
      status: 'AUTHORIZED',
      validatedByUserId: null,
    });

    await http()
      .patch(`/api/v1/visitors/${visitor1.id}`)
      .set(authHeader(securityToken))
      .send({ status: 'AUTHORIZED' })
      .expect(400);

    // Segundo invitado del residente, para manana.
    const second = await http()
      .post('/api/v1/visitors')
      .set(authHeader(residentToken))
      .send({
        fullName: 'Jorge Luis Ramirez Soto',
        documentNumber: '43890127',
        visitDate: tomorrow,
        guestsCount: 2,
      })
      .expect(201);
    expect(second.body.data).toMatchObject({
      propertyLinkId: residentLinkId,
      propertyCode: samplePropertyCode,
      status: 'PENDING',
      visitDate: tomorrow,
    });
    visitor2 = second.body.data as typeof visitor2;
    createdVisitorIds.add(visitor2.id);

    const rejected = await http()
      .patch(`/api/v1/visitors/${visitor2.id}`)
      .set(authHeader(securityToken))
      .send({ status: 'REJECTED' })
      .expect(200);
    expect(rejected.body.data.status).toBe('REJECTED');

    await http()
      .patch(`/api/v1/visitors/${visitor2.id}`)
      .set(authHeader(residentToken))
      .send({ guestsCount: 4 })
      .expect(400);
    await http()
      .post(`/api/v1/visitors/${visitor2.id}/cancel`)
      .set(authHeader(residentToken))
      .expect(400);
  });

  it('valida el código QR y registra ingreso y salida', async () => {
    await http()
      .post('/api/v1/visitors/validate-qr')
      .set(authHeader(securityToken))
      .send({ code: 'PH-VIS-NOEXISTE123' })
      .expect(404);

    // Invitado pendiente: no puede ingresar; luego se cancela.
    const pending = await http()
      .post('/api/v1/visitors')
      .set(authHeader(residentToken))
      .send({ fullName: 'Miguel Quispe Rojas', visitDate: today, guestsCount: 1 })
      .expect(201);
    const visitor5 = pending.body.data as { id: number; authorizationCode: string };
    createdVisitorIds.add(visitor5.id);

    await http()
      .post('/api/v1/visitors/validate-qr')
      .set(authHeader(securityToken))
      .send({ code: visitor5.authorizationCode })
      .expect(400);

    const cancelledPending = await http()
      .post(`/api/v1/visitors/${visitor5.id}/cancel`)
      .set(authHeader(residentToken))
      .expect(200);
    expect(cancelledPending.body.data.status).toBe('CANCELLED');
    expect(cancelledPending.body.data.cancelledAt).toBeTruthy();

    await http()
      .post('/api/v1/visitors/validate-qr')
      .set(authHeader(securityToken))
      .send({ code: visitor5.authorizationCode })
      .expect(400);
    await http()
      .post(`/api/v1/visitors/${visitor5.id}/cancel`)
      .set(authHeader(residentToken))
      .expect(400);

    // Invitado rechazado: no puede ingresar.
    await http()
      .post('/api/v1/visitors/validate-qr')
      .set(authHeader(securityToken))
      .send({ code: visitor2.authorizationCode })
      .expect(400);

    // Invitado autorizado para manana: el QR no sirve hoy.
    const tomorrowVisitor = await http()
      .post('/api/v1/visitors')
      .set(authHeader(residentToken))
      .send({ fullName: 'Ana Torres Vega', visitDate: tomorrow, guestsCount: 1 })
      .expect(201);
    const visitor4 = tomorrowVisitor.body.data as { id: number; authorizationCode: string };
    createdVisitorIds.add(visitor4.id);

    await http()
      .patch(`/api/v1/visitors/${visitor4.id}`)
      .set(authHeader(securityToken))
      .send({ status: 'AUTHORIZED' })
      .expect(200);

    await http()
      .post('/api/v1/visitors/validate-qr')
      .set(authHeader(securityToken))
      .send({ code: visitor4.authorizationCode })
      .expect(400);

    const cancelledTomorrow = await http()
      .post(`/api/v1/visitors/${visitor4.id}/cancel`)
      .set(authHeader(residentToken))
      .expect(200);
    expect(cancelledTomorrow.body.data.status).toBe('CANCELLED');

    // El residente no tiene visitors.validate.
    await http()
      .post('/api/v1/visitors/validate-qr')
      .set(authHeader(residentToken))
      .send({ code: visitor1.authorizationCode })
      .expect(403);

    const checkedIn = await http()
      .post('/api/v1/visitors/validate-qr')
      .set(authHeader(securityToken))
      .send({ code: visitor1.authorizationCode })
      .expect(200);
    expect(checkedIn.body.data).toMatchObject({
      action: 'CHECKED_IN',
      visitor: {
        id: visitor1.id,
        status: 'CHECKED_IN',
        validatedByUserId: securityUserId,
        checkedOutAt: null,
      },
    });
    expect(checkedIn.body.data.visitor.checkedInAt).toBeTruthy();

    await http()
      .patch(`/api/v1/visitors/${visitor1.id}`)
      .set(authHeader(residentToken))
      .send({ observations: 'Intento tras ingreso' })
      .expect(400);

    const checkedOut = await http()
      .post('/api/v1/visitors/validate-qr')
      .set(authHeader(securityToken))
      .send({ code: visitor1.authorizationCode })
      .expect(200);
    expect(checkedOut.body.data).toMatchObject({
      action: 'CHECKED_OUT',
      visitor: {
        id: visitor1.id,
        status: 'CHECKED_OUT',
        validatedByUserId: securityUserId,
      },
    });
    expect(checkedOut.body.data.visitor.checkedInAt).toBeTruthy();
    expect(checkedOut.body.data.visitor.checkedOutAt).toBeTruthy();

    await http()
      .post('/api/v1/visitors/validate-qr')
      .set(authHeader(securityToken))
      .send({ code: visitor1.authorizationCode })
      .expect(400);
    await http()
      .post(`/api/v1/visitors/${visitor1.id}/cancel`)
      .set(authHeader(residentToken))
      .expect(400);

    // El código se normaliza a mayúsculas y registra ingreso y salida.
    const securityCheckIn = await http()
      .post('/api/v1/visitors/validate-qr')
      .set(authHeader(securityToken))
      .send({ code: visitor3.authorizationCode.toLowerCase() })
      .expect(200);
    expect(securityCheckIn.body.data.action).toBe('CHECKED_IN');
    const securityCheckOut = await http()
      .post('/api/v1/visitors/validate-qr')
      .set(authHeader(securityToken))
      .send({ code: visitor3.authorizationCode })
      .expect(200);
    expect(securityCheckOut.body.data.action).toBe('CHECKED_OUT');

    const audits = await dataSource.query<Array<{ action: string }>>(
      "SELECT action FROM audit_logs WHERE id > ? AND module = 'visitors'",
      [maxAuditId],
    );
    const actions = audits.map((row) => row.action);
    expect(actions).toEqual(
      expect.arrayContaining([
        'VISITOR_CREATED',
        'VISITOR_UPDATED',
        'VISITOR_AUTHORIZED',
        'VISITOR_REJECTED',
        'VISITOR_CANCELLED',
        'VISITOR_CHECKED_IN',
        'VISITOR_CHECKED_OUT',
      ]),
    );

    const leakedCodes = await dataSource.query<Array<{ id: number }>>(
      "SELECT id FROM audit_logs WHERE id > ? AND module = 'visitors' AND metadata LIKE '%PH-VIS-%'",
      [maxAuditId],
    );
    expect(leakedCodes).toHaveLength(0);
  });

  it('consulta historial con filtros, orden y alcance por rol', async () => {
    // Hasta aquí hay 5 invitados: 4 del residente (1, 2, 4, 5) y 1 de seguridad (3).
    const history = await http()
      .get('/api/v1/visitors')
      .query({ limit: 2, page: 1 })
      .set(authHeader(securityToken))
      .expect(200);
    expect(history.body.data.meta).toMatchObject({ page: 1, limit: 2, total: 5 });
    expect(history.body.data.items).toHaveLength(2);
    expect(JSON.stringify(history.body)).not.toContain('passwordHash');

    const checkedOut = await http()
      .get('/api/v1/visitors')
      .query({ status: 'CHECKED_OUT', limit: 100 })
      .set(authHeader(securityToken))
      .expect(200);
    expect(checkedOut.body.data.meta.total).toBe(2);
    expect(
      (checkedOut.body.data.items as Array<{ id: number; status: string }>).every(
        (item) => item.status === 'CHECKED_OUT',
      ),
    ).toBe(true);

    const byProperty = await http()
      .get('/api/v1/visitors')
      .query({ propertyCode: samplePropertyCode, limit: 100 })
      .set(authHeader(securityToken))
      .expect(200);
    expect(byProperty.body.data.meta.total).toBe(4);
    expect(
      (byProperty.body.data.items as Array<{ propertyCode: string }>).every(
        (item) => item.propertyCode === samplePropertyCode,
      ),
    ).toBe(true);

    const byDate = await http()
      .get('/api/v1/visitors')
      .query({ visitDate: tomorrow, limit: 100 })
      .set(authHeader(securityToken))
      .expect(200);
    expect(byDate.body.data.meta.total).toBe(2);
    expect(
      (byDate.body.data.items as Array<{ visitDate: string }>).every(
        (item) => item.visitDate === tomorrow,
      ),
    ).toBe(true);

    const byRange = await http()
      .get('/api/v1/visitors')
      .query({ fromDate: tomorrow, toDate: tomorrow, limit: 100 })
      .set(authHeader(securityToken))
      .expect(200);
    expect(byRange.body.data.meta.total).toBe(2);

    const bySearch = await http()
      .get('/api/v1/visitors')
      .query({ search: 'Rosa Delgado', limit: 10 })
      .set(authHeader(securityToken))
      .expect(200);
    expect(bySearch.body.data.meta.total).toBe(1);
    expect(bySearch.body.data.items[0].id).toBe(visitor1.id);

    const sorted = await http()
      .get('/api/v1/visitors')
      .query({ sortBy: 'fullName', order: 'asc', limit: 100 })
      .set(authHeader(securityToken))
      .expect(200);
    const names = (sorted.body.data.items as Array<{ fullName: string }>).map(
      (item) => item.fullName,
    );
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    expect(names[0]).toBe('Ana Torres Vega');

    const residentHistory = await http()
      .get('/api/v1/visitors')
      .query({ limit: 100 })
      .set(authHeader(residentToken))
      .expect(200);
    expect(residentHistory.body.data.meta.total).toBe(4);
    expect(
      (
        residentHistory.body.data.items as Array<{ registeredByUserId: number; id: number }>
      ).every(
        (item) =>
          item.registeredByUserId === residentUserId &&
          [visitor3.id].every((hiddenId) => item.id !== hiddenId),
      ),
    ).toBe(true);

    const residentRejected = await http()
      .get('/api/v1/visitors')
      .query({ status: 'REJECTED' })
      .set(authHeader(residentToken))
      .expect(200);
    expect(residentRejected.body.data.meta.total).toBe(1);
    expect(residentRejected.body.data.items[0].id).toBe(visitor2.id);

    const staffHistory = await http()
      .get('/api/v1/visitors')
      .query({ limit: 100 })
      .set(authHeader(staffToken))
      .expect(200);
    expect(staffHistory.body.data.meta.total).toBe(5);

    // Personal con visitors.manage puede autorizar y cancelar un invitado pendiente.
    const pending = await http()
      .post('/api/v1/visitors')
      .set(authHeader(residentToken))
      .send({ fullName: 'Pedro Vargas Leon', visitDate: today, guestsCount: 1 })
      .expect(201);
    const visitor6 = pending.body.data as { id: number };
    createdVisitorIds.add(visitor6.id);

    const staffAuthorized = await http()
      .patch(`/api/v1/visitors/${visitor6.id}`)
      .set(authHeader(staffToken))
      .send({ status: 'AUTHORIZED' })
      .expect(200);
    expect(staffAuthorized.body.data.status).toBe('AUTHORIZED');

    const staffCancelled = await http()
      .post(`/api/v1/visitors/${visitor6.id}/cancel`)
      .set(authHeader(staffToken))
      .expect(200);
    expect(staffCancelled.body.data.status).toBe('CANCELLED');

    const adminHistory = await http()
      .get('/api/v1/visitors')
      .query({ limit: 100 })
      .set(authHeader(adminToken))
      .expect(200);
    expect(adminHistory.body.data.meta.total).toBe(6);

    await http()
      .get('/api/v1/visitors')
      .query({ status: 'INVALIDO' })
      .set(authHeader(securityToken))
      .expect(400);
    await http()
      .get('/api/v1/visitors')
      .query({ visitDate: '2026-02-30' })
      .set(authHeader(securityToken))
      .expect(400);
    await http()
      .get('/api/v1/visitors/abc')
      .set(authHeader(securityToken))
      .expect(400);
    await http()
      .get('/api/v1/visitors/999999999')
      .set(authHeader(adminToken))
      .expect(404);
  });
});
