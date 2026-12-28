import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import { APP_CONNECTION } from '../src/database/connection-names.js';

interface JwtPayload {
  sid: string;
}

const DEMO_PASSWORD = 'DemoPass123!';

function decodeJwt(token: string): JwtPayload {
  const segment = token.split('.')[1] ?? '';
  return JSON.parse(Buffer.from(segment, 'base64url').toString('utf8')) as JwtPayload;
}

function authHeader(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

describe('Notificaciones, dispositivos y auditoría (e2e)', () => {
  let app: NestExpressApplication;
  let dataSource: DataSource;

  const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const residentTokenFcm = `token-resident-${suffix}`;
  const adminTokenFcm = `token-admin-${suffix}`;

  const trackedSessionIds = new Set<string>();
  const createdNotificationIds = new Set<number>();
  const createdDeviceIds = new Set<number>();

  let residentToken = '';
  let residentUserId = 0;
  let adminToken = '';
  let adminUserId = 0;
  let staffToken = '';
  let maxAuditId = 0;

  const http = (): ReturnType<typeof request> => request(app.getHttpServer());

  function trackAccessToken(accessToken: string): void {
    trackedSessionIds.add(decodeJwt(accessToken).sid);
  }

  async function login(identifier: string): Promise<{ token: string; userId: number }> {
    const response = await http()
      .post('/api/v1/auth/login')
      .send({ identifier, password: DEMO_PASSWORD })
      .expect(200);
    const accessToken = String(response.body.data.accessToken);
    trackAccessToken(accessToken);
    const user = response.body.data.user as { id: number };
    return { token: accessToken, userId: Number(user.id) };
  }

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();

    dataSource = app.get<DataSource>(getDataSourceToken(APP_CONNECTION));

    const auditRows = await dataSource.query<Array<{ maxId: number | string | null }>>(
      'SELECT COALESCE(MAX(id), 0) AS maxId FROM audit_logs',
    );
    maxAuditId = Number(auditRows[0]?.maxId ?? 0);

    const residentLogin = await login('residente@playahonda.test');
    residentToken = residentLogin.token;
    residentUserId = residentLogin.userId;

    const adminLogin = await login('admin@playahonda.test');
    adminToken = adminLogin.token;
    adminUserId = adminLogin.userId;

    staffToken = (await login('staff@playahonda.test')).token;
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.query('DELETE FROM audit_logs WHERE id > ?', [maxAuditId]);
      for (const id of createdNotificationIds) {
        await dataSource.query('DELETE FROM notifications WHERE id = ?', [id]);
      }
      for (const id of createdDeviceIds) {
        await dataSource.query('DELETE FROM devices WHERE id = ?', [id]);
      }
      await dataSource.query('DELETE FROM devices WHERE fcm_token IN (?, ?)', [
        residentTokenFcm,
        adminTokenFcm,
      ]);
      for (const sessionId of trackedSessionIds) {
        await dataSource.query('DELETE FROM sessions WHERE id = ?', [sessionId]);
      }
    }
    await app?.close();
  });

  it('registra dispositivos, lista y marca notificaciones y envía push preparado', async () => {
    // Registro de dispositivo del residente.
    const registered = await http()
      .post('/api/v1/notifications/devices')
      .set(authHeader(residentToken))
      .send({
        platform: 'ANDROID',
        fcmToken: residentTokenFcm,
        deviceName: 'Pixel de prueba',
        appVersion: '1.0.0',
      })
      .expect(200);
    expect(registered.body.data).toMatchObject({
      platform: 'ANDROID',
      deviceName: 'Pixel de prueba',
      appVersion: '1.0.0',
      hasPushToken: true,
    });
    expect(registered.body.data.fcmToken).toBeUndefined();
    expect(JSON.stringify(registered.body)).not.toContain(residentTokenFcm);
    const residentDeviceId = Number(registered.body.data.id);
    createdDeviceIds.add(residentDeviceId);

    // Registrar el mismo dispositivo de nuevo lo actualiza, no lo duplica.
    const updated = await http()
      .post('/api/v1/notifications/devices')
      .set(authHeader(residentToken))
      .send({
        platform: 'ANDROID',
        fcmToken: residentTokenFcm,
        deviceName: 'Pixel renombrado',
        appVersion: '1.0.1',
      })
      .expect(200);
    expect(updated.body.data.id).toBe(residentDeviceId);
    expect(updated.body.data.deviceName).toBe('Pixel renombrado');
    expect(updated.body.data.appVersion).toBe('1.0.1');

    // Si el token pertenece a otro usuario, el dispositivo se reasigna.
    const reassigned = await http()
      .post('/api/v1/notifications/devices')
      .set(authHeader(adminToken))
      .send({ platform: 'ANDROID', fcmToken: residentTokenFcm, deviceName: 'Equipo admin' })
      .expect(200);
    expect(reassigned.body.data.id).toBe(residentDeviceId);
    expect(reassigned.body.data.deviceName).toBe('Equipo admin');

    // El residente lo recupera con su propio registro.
    await http()
      .post('/api/v1/notifications/devices')
      .set(authHeader(residentToken))
      .send({ platform: 'ANDROID', fcmToken: residentTokenFcm, deviceName: 'Pixel residente' })
      .expect(200);

    // Dispositivo del administrador.
    const adminDevice = await http()
      .post('/api/v1/notifications/devices')
      .set(authHeader(adminToken))
      .send({ platform: 'IOS', fcmToken: adminTokenFcm, deviceName: 'iPhone admin' })
      .expect(200);
    const adminDeviceId = Number(adminDevice.body.data.id);
    createdDeviceIds.add(adminDeviceId);

    // Validaciones de registro.
    await http().post('/api/v1/notifications/devices').send({ platform: 'ANDROID' }).expect(401);
    await http()
      .post('/api/v1/notifications/devices')
      .set(authHeader(residentToken))
      .send({ platform: 'WINDOWS' })
      .expect(400);

    // Envío de notificaciones: solo con notifications.manage.
    const residentType = `RES${suffix}`;
    const adminType = `ADM${suffix}`;
    await http()
      .post('/api/v1/notifications')
      .set(authHeader(residentToken))
      .send({ userId: residentUserId, title: 'No permitido', body: 'Sin permiso.' })
      .expect(403);
    await http()
      .post('/api/v1/notifications')
      .set(authHeader(staffToken))
      .send({ userId: residentUserId, title: 'No permitido', body: 'Sin permiso.' })
      .expect(403);
    await http()
      .post('/api/v1/notifications')
      .set(authHeader(adminToken))
      .send({ userId: residentUserId, title: '', body: 'Sin título.' })
      .expect(400);
    await http()
      .post('/api/v1/notifications')
      .set(authHeader(adminToken))
      .send({ userId: 999999999, title: 'Destino inexistente', body: 'Prueba.' })
      .expect(404);

    const sent = await http()
      .post('/api/v1/notifications')
      .set(authHeader(adminToken))
      .send({
        userId: residentUserId,
        title: `Aviso ${suffix}`,
        body: 'Comunicado de prueba para el residente.',
        type: residentType,
        data: { screen: 'news', id: 7 },
      })
      .expect(201);
    expect(sent.body.data.notification).toMatchObject({
      userId: residentUserId,
      type: residentType,
      isRead: false,
      readAt: null,
      data: { screen: 'news', id: 7 },
    });
    // Firebase está deshabilitado en pruebas: el envío queda como SKIPPED pero la notificación se guarda.
    expect(sent.body.data.deliveries).toEqual({ total: 1, sent: 0, failed: 0, skipped: 1 });
    const residentNotificationId = Number(sent.body.data.notification.id);
    createdNotificationIds.add(residentNotificationId);

    const deliveryRows = await dataSource.query<Array<{ status: string; deviceId: number }>>(
      'SELECT status, device_id AS deviceId FROM notification_deliveries WHERE notification_id = ?',
      [residentNotificationId],
    );
    expect(deliveryRows).toEqual([{ status: 'SKIPPED', deviceId: residentDeviceId }]);

    const sentToAdmin = await http()
      .post('/api/v1/notifications')
      .set(authHeader(adminToken))
      .send({
        userId: adminUserId,
        title: `Aviso admin ${suffix}`,
        body: 'Notificación solo para administración.',
        type: adminType,
      })
      .expect(201);
    const adminNotificationId = Number(sentToAdmin.body.data.notification.id);
    createdNotificationIds.add(adminNotificationId);

    // Listado: cada usuario ve solo lo suyo, con filtros y orden controlado.
    const residentList = await http()
      .get('/api/v1/notifications')
      .query({ type: residentType, sortBy: 'createdAt', order: 'desc' })
      .set(authHeader(residentToken))
      .expect(200);
    expect(residentList.body.data.items).toHaveLength(1);
    expect(residentList.body.data.items[0]).toMatchObject({
      id: residentNotificationId,
      title: `Aviso ${suffix}`,
      isRead: false,
    });
    expect(residentList.body.data.meta).toMatchObject({ page: 1, total: 1 });
    expect(typeof residentList.body.data.unreadCount).toBe('number');
    expect(residentList.body.data.unreadCount).toBeGreaterThanOrEqual(1);

    const residentAdminType = await http()
      .get('/api/v1/notifications')
      .query({ type: adminType })
      .set(authHeader(residentToken))
      .expect(200);
    expect(residentAdminType.body.data.items).toHaveLength(0);

    const unreadList = await http()
      .get('/api/v1/notifications')
      .query({ type: residentType, isRead: 'false' })
      .set(authHeader(residentToken))
      .expect(200);
    expect(unreadList.body.data.items).toHaveLength(1);
    const readNone = await http()
      .get('/api/v1/notifications')
      .query({ type: residentType, isRead: 'true' })
      .set(authHeader(residentToken))
      .expect(200);
    expect(readNone.body.data.items).toHaveLength(0);

    const searchList = await http()
      .get('/api/v1/notifications')
      .query({ search: suffix })
      .set(authHeader(residentToken))
      .expect(200);
    expect(searchList.body.data.items).toHaveLength(1);

    await http()
      .get('/api/v1/notifications')
      .query({ sortBy: 'passwordHash' })
      .set(authHeader(residentToken))
      .expect(400);

    // Marcar como leída: solo propias, idempotente.
    const read = await http()
      .patch(`/api/v1/notifications/${residentNotificationId}/read`)
      .set(authHeader(residentToken))
      .expect(200);
    expect(read.body.data.isRead).toBe(true);
    expect(read.body.data.readAt).toBeTruthy();
    const readAtFirst = read.body.data.readAt as string;

    const readAgain = await http()
      .patch(`/api/v1/notifications/${residentNotificationId}/read`)
      .set(authHeader(residentToken))
      .expect(200);
    expect(readAgain.body.data.readAt).toBe(readAtFirst);

    await http()
      .patch(`/api/v1/notifications/${adminNotificationId}/read`)
      .set(authHeader(residentToken))
      .expect(404);
    await http()
      .patch('/api/v1/notifications/987654321/read')
      .set(authHeader(residentToken))
      .expect(404);
    await http()
      .patch('/api/v1/notifications/abc/read')
      .set(authHeader(residentToken))
      .expect(400);

    const unreadAfter = await http()
      .get('/api/v1/notifications')
      .query({ type: residentType, isRead: 'false' })
      .set(authHeader(residentToken))
      .expect(200);
    expect(unreadAfter.body.data.items).toHaveLength(0);

    // Auditoría: solo con audit.read.
    await http().get('/api/v1/audit-logs').set(authHeader(residentToken)).expect(403);
    await http().get('/api/v1/audit-logs').set(authHeader(staffToken)).expect(403);

    const auditList = await http()
      .get('/api/v1/audit-logs')
      .query({ module: 'notifications', entityType: 'Notification', entityId: residentNotificationId })
      .set(authHeader(adminToken))
      .expect(200);
    const actions = (auditList.body.data.items as Array<{ action: string }>).map((item) => item.action);
    expect(actions).toEqual(expect.arrayContaining(['NOTIFICATION_SENT', 'NOTIFICATION_READ']));
    expect(auditList.body.data.meta).toMatchObject({ page: 1 });

    const deviceAudits = await http()
      .get('/api/v1/audit-logs')
      .query({ module: 'notifications', action: 'DEVICE_REGISTERED' })
      .set(authHeader(adminToken))
      .expect(200);
    expect(deviceAudits.body.data.items.length).toBeGreaterThanOrEqual(1);
    expect(JSON.stringify(deviceAudits.body)).not.toContain(residentTokenFcm);
    expect(JSON.stringify(deviceAudits.body)).not.toContain(adminTokenFcm);

    await http()
      .get('/api/v1/audit-logs')
      .query({ sortBy: 'passwordHash' })
      .set(authHeader(adminToken))
      .expect(400);
    await http()
      .get('/api/v1/audit-logs')
      .query({ from: 'no-es-fecha' })
      .set(authHeader(adminToken))
      .expect(400);

    // Los registros de auditoría de la prueba no guardan tokens ni contraseñas.
    const auditRows = await dataSource.query<Array<{ metadata: unknown; description: string | null }>>(
      'SELECT metadata, description FROM audit_logs WHERE id > ?',
      [maxAuditId],
    );
    const serialized = JSON.stringify(auditRows);
    expect(serialized).not.toContain(residentTokenFcm);
    expect(serialized).not.toContain(adminTokenFcm);
    expect(serialized).not.toContain('DemoPass123!');
  });
});
