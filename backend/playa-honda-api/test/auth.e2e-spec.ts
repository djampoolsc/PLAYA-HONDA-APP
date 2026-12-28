import { createHash, randomBytes } from 'node:crypto';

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

interface JwtPayload {
  sub: number;
  sid: string;
  role: string;
  type: string;
  iss?: string;
  aud?: string | string[];
  exp?: number;
  iat?: number;
}

interface OwnerRow {
  id_propietario: number;
  documento: string;
  estado: string;
  codigo: string;
}

interface AuditRow {
  action: string;
  metadata: unknown;
}

const DEMO_PASSWORD = 'DemoPass123!';
const NEW_PASSWORD = 'NuevaClave456!';

function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function decodeJwt(token: string): JwtPayload {
  const segment = token.split('.')[1] ?? '';
  return JSON.parse(Buffer.from(segment, 'base64url').toString('utf8')) as JwtPayload;
}

function authHeader(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

function metadataReason(metadata: unknown): string | undefined {
  if (typeof metadata === 'string') {
    try {
      return (JSON.parse(metadata) as { reason?: string }).reason;
    } catch {
      return undefined;
    }
  }
  return (metadata as { reason?: string } | null)?.reason;
}

describe('Autenticación, roles, permisos y auditoría (e2e)', () => {
  let app: NestExpressApplication;
  let dataSource: DataSource;
  let originalDatabase: OriginalDatabaseService;

  const suffix = `${Date.now()}_${Math.floor(Math.random() * 10_000)}`;
  const pendingEmail = `e2e.auth.pending.${suffix}@example.test`;
  const roleCode = `E2E_${Date.now()}`;
  const trackedSessionIds = new Set<string>();

  let owner: OwnerRow;
  let maxAuditId = 0;
  let targetUserId = 0;
  let superadminId = 0;
  let superadminToken = '';
  let adminToken = '';
  let targetAccessToken = '';
  let targetRefreshToken = '';
  let targetRefreshSessionId = '';
  let roleId = 0;

  const http = (): ReturnType<typeof request> => request(app.getHttpServer());

  function trackAccessToken(accessToken: string): JwtPayload {
    const payload = decodeJwt(accessToken);
    trackedSessionIds.add(payload.sid);
    return payload;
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

    // Limpieza defensiva de ejecuciones anteriores interrumpidas.
    await dataSource.query("DELETE FROM users WHERE email LIKE 'e2e.auth.%@example.test'");
    await dataSource.query("DELETE FROM roles WHERE code LIKE 'E2E_%'");

    const auditRows = await dataSource.query<Array<{ maxId: number | string | null }>>(
      'SELECT COALESCE(MAX(id), 0) AS maxId FROM audit_logs',
    );
    maxAuditId = Number(auditRows[0]?.maxId ?? 0);

    const appDniRows = await dataSource.query<Array<{ dni: string | null }>>(
      'SELECT dni FROM users WHERE dni IS NOT NULL',
    );
    const appDnis = new Set(appDniRows.map((row) => row.dni));

    const owners = await originalDatabase.queryReadOnly<OwnerRow[]>(
      `SELECT p.id_propietario, p.documento, p.estado, pr.codigo
         FROM Propietarios p
         INNER JOIN Propiedades pr ON pr.id_propietario = p.id_propietario
        WHERE p.estado = 'activo'
          AND p.documento IS NOT NULL
          AND p.documento <> ''
        ORDER BY pr.codigo
        LIMIT 100`,
    );
    const candidate = owners.find((row) => !appDnis.has(row.documento));
    if (!candidate) {
      throw new Error('No hay un propietario activo libre en la base original para la prueba e2e.');
    }
    owner = candidate;
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.query('DELETE FROM audit_logs WHERE id > ?', [maxAuditId]);
      for (const sessionId of trackedSessionIds) {
        await dataSource.query('DELETE FROM sessions WHERE id = ?', [sessionId]);
      }
      // sessions, property_links y password_reset_tokens se eliminan en cascada.
      await dataSource.query("DELETE FROM users WHERE email LIKE 'e2e.auth.%@example.test'");
      await dataSource.query("DELETE FROM roles WHERE code LIKE 'E2E_%'");
    }
    await app?.close();
  });

  it('registra una solicitud PENDING con rol RESIDENT, vínculo pendiente y sin exponer el hash', async () => {
    const response = await http()
      .post('/api/v1/auth/register')
      .send({
        firstName: 'Ana',
        lastName: 'Prueba E2E',
        dni: owner.documento,
        email: pendingEmail,
        phone: '999111222',
        password: DEMO_PASSWORD,
        propertyCode: owner.codigo,
      })
      .expect(201);

    expect(response.body).toMatchObject({
      success: true,
      data: {
        propertyLinkRequested: true,
        user: {
          email: pendingEmail,
          dni: owner.documento,
          status: 'PENDING',
          role: { code: 'RESIDENT' },
        },
      },
    });
    const serialized = JSON.stringify(response.body);
    expect(serialized).not.toContain('passwordHash');
    expect(serialized).not.toContain('$argon2');

    targetUserId = Number(response.body.data.user.id);
    expect(targetUserId).toBeGreaterThan(0);

    const users = await dataSource.query<Array<{ status: string; password_hash: string }>>(
      'SELECT status, password_hash FROM users WHERE id = ?',
      [targetUserId],
    );
    expect(users[0]?.status).toBe('PENDING');
    expect(users[0]?.password_hash.startsWith('$argon2id$')).toBe(true);

    const links = await dataSource.query<
      Array<{
        status: string;
        verification_method: string;
        original_owner_id: number;
        original_property_code: string;
      }>
    >(
      'SELECT status, verification_method, original_owner_id, original_property_code FROM property_links WHERE user_id = ?',
      [targetUserId],
    );
    expect(links).toHaveLength(1);
    expect(links[0]).toMatchObject({
      status: 'PENDING',
      verification_method: 'DOCUMENT_AND_PROPERTY',
      original_owner_id: owner.id_propietario,
      original_property_code: owner.codigo,
    });

    const audits = await dataSource.query<AuditRow[]>(
      'SELECT action, metadata FROM audit_logs WHERE user_id = ? AND action = ?',
      [targetUserId, 'AUTH_REGISTER'],
    );
    expect(audits).toHaveLength(1);
  });

  it('rechaza el registro si se intenta inyectar un rol', async () => {
    const email = `e2e.auth.role.${suffix}@example.test`;
    const response = await http()
      .post('/api/v1/auth/register')
      .send({
        firstName: 'Ana',
        lastName: 'Intrusa',
        dni: `R${suffix}`,
        email,
        password: DEMO_PASSWORD,
        role: 'SUPERADMIN',
      })
      .expect(400);

    expect(response.body).toMatchObject({ success: false, statusCode: 400 });
    const users = await dataSource.query<Array<{ id: number }>>(
      'SELECT id FROM users WHERE email = ?',
      [email],
    );
    expect(users).toHaveLength(0);
  });

  it('rechaza el registro si el DNI no coincide con la propiedad indicada', async () => {
    const email = `e2e.auth.badprop.${suffix}@example.test`;
    const response = await http()
      .post('/api/v1/auth/register')
      .send({
        firstName: 'Ana',
        lastName: 'Sin Propiedad',
        dni: `B${suffix}`,
        email,
        password: DEMO_PASSWORD,
        propertyCode: 'NO-EXISTE-999',
      })
      .expect(400);

    expect(response.body).toMatchObject({ success: false, statusCode: 400 });
    expect(String(response.body.message)).toContain('No pudimos verificar');
    const users = await dataSource.query<Array<{ id: number }>>(
      'SELECT id FROM users WHERE email = ?',
      [email],
    );
    expect(users).toHaveLength(0);
  });

  it('rechaza un registro duplicado por correo', async () => {
    const response = await http()
      .post('/api/v1/auth/register')
      .send({
        firstName: 'Ana',
        lastName: 'Duplicada',
        dni: `D${suffix}`,
        email: pendingEmail,
        password: DEMO_PASSWORD,
      })
      .expect(409);

    expect(response.body).toMatchObject({ success: false, statusCode: 409 });
  });

  it('bloquea el login de una cuenta pendiente y la habilita tras la aprobación', async () => {
    const blocked = await http()
      .post('/api/v1/auth/login')
      .send({ identifier: pendingEmail, password: DEMO_PASSWORD })
      .expect(403);
    expect(String(blocked.body.message)).toContain('pendiente de aprobación');

    const blockedAudit = await dataSource.query<AuditRow[]>(
      'SELECT action, metadata FROM audit_logs WHERE user_id = ? AND action = ?',
      [targetUserId, 'AUTH_LOGIN_BLOCKED'],
    );
    expect(blockedAudit).toHaveLength(1);

    const superadminLogin = await http()
      .post('/api/v1/auth/login')
      .send({ identifier: 'superadmin@playahonda.test', password: DEMO_PASSWORD })
      .expect(200);

    superadminToken = String(superadminLogin.body.data.accessToken);
    superadminId = Number(superadminLogin.body.data.user.id);
    trackAccessToken(superadminToken);
    expect(superadminLogin.body.data.user.permissions).toContain('roles.manage');

    const approval = await http()
      .patch(`/api/v1/users/${targetUserId}/status`)
      .set(authHeader(superadminToken))
      .send({ status: 'ACTIVE' })
      .expect(200);
    expect(approval.body.data).toMatchObject({ id: targetUserId, status: 'ACTIVE' });

    const links = await dataSource.query<
      Array<{ status: string; reviewed_by_user_id: number | null; reviewed_at: Date | null }>
    >('SELECT status, reviewed_by_user_id, reviewed_at FROM property_links WHERE user_id = ?', [
      targetUserId,
    ]);
    expect(links[0]?.status).toBe('VERIFIED');
    expect(Number(links[0]?.reviewed_by_user_id)).toBe(superadminId);
    expect(links[0]?.reviewed_at).toBeTruthy();

    const login = await http()
      .post('/api/v1/auth/login')
      .send({ identifier: owner.documento, password: DEMO_PASSWORD })
      .expect(200);

    targetAccessToken = String(login.body.data.accessToken);
    targetRefreshToken = String(login.body.data.refreshToken);
    expect(login.body.data).toMatchObject({ tokenType: 'Bearer', expiresIn: 900 });
    expect(JSON.stringify(login.body)).not.toContain('passwordHash');
    expect(targetRefreshToken.split('.')).toHaveLength(1);

    const payload = trackAccessToken(targetAccessToken);
    targetRefreshSessionId = payload.sid;
    expect(payload).toMatchObject({
      sub: targetUserId,
      role: 'RESIDENT',
      type: 'access',
      iss: 'playa-honda-api',
    });
    expect(payload.aud).toBe('playa-honda-app');
    expect(payload.exp).toBeGreaterThan(payload.iat ?? 0);

    const sessions = await dataSource.query<Array<{ refresh_token_hash: string }>>(
      'SELECT refresh_token_hash FROM sessions WHERE id = ?',
      [targetRefreshSessionId],
    );
    expect(sessions[0]?.refresh_token_hash).toHaveLength(64);
    expect(sessions[0]?.refresh_token_hash).toBe(sha256Hex(targetRefreshToken));
    expect(sessions[0]?.refresh_token_hash).not.toBe(targetRefreshToken);

    const profile = await http()
      .get('/api/v1/auth/profile')
      .set(authHeader(targetAccessToken))
      .expect(200);
    expect(profile.body.data).toMatchObject({
      email: pendingEmail,
      status: 'ACTIVE',
      role: { code: 'RESIDENT' },
    });
    expect(profile.body.data.permissions).toContain('news.read');
    expect(profile.body.data.permissions).not.toContain('users.read');
    expect(JSON.stringify(profile.body)).not.toContain('passwordHash');

    const loginAudit = await dataSource.query<AuditRow[]>(
      'SELECT action, metadata FROM audit_logs WHERE user_id = ? AND action = ?',
      [targetUserId, 'AUTH_LOGIN'],
    );
    expect(loginAudit).toHaveLength(1);
  });

  it('rota el refresh token y revoca todas las sesiones si se reutiliza uno revocado', async () => {
    const refreshed = await http()
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: targetRefreshToken })
      .expect(200);

    const newAccessToken = String(refreshed.body.data.accessToken);
    const newRefreshToken = String(refreshed.body.data.refreshToken);
    trackAccessToken(newAccessToken);
    expect(newRefreshToken).not.toBe(targetRefreshToken);

    const rotated = await dataSource.query<Array<{ revoked_at: Date | null }>>(
      'SELECT revoked_at FROM sessions WHERE id = ?',
      [targetRefreshSessionId],
    );
    expect(rotated[0]?.revoked_at).toBeTruthy();

    // Reutilizar el token anterior es un indicador de robo.
    await http()
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: targetRefreshToken })
      .expect(401);

    const activeSessions = await dataSource.query<Array<{ total: number }>>(
      'SELECT COUNT(*) AS total FROM sessions WHERE user_id = ? AND revoked_at IS NULL',
      [targetUserId],
    );
    expect(Number(activeSessions[0]?.total)).toBe(0);

    await http()
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: newRefreshToken })
      .expect(401);
    await http()
      .get('/api/v1/auth/profile')
      .set(authHeader(newAccessToken))
      .expect(401);

    const reuseAudit = await dataSource.query<AuditRow[]>(
      'SELECT action, metadata FROM audit_logs WHERE user_id = ? AND action = ?',
      [targetUserId, 'AUTH_REFRESH_REUSE_DETECTED'],
    );
    expect(reuseAudit.length).toBeGreaterThanOrEqual(1);
  });

  it('cierra la sesión con logout e invalida access y refresh tokens', async () => {
    const login = await http()
      .post('/api/v1/auth/login')
      .send({ identifier: pendingEmail, password: DEMO_PASSWORD })
      .expect(200);
    const accessToken = String(login.body.data.accessToken);
    const refreshToken = String(login.body.data.refreshToken);
    trackAccessToken(accessToken);

    await http().get('/api/v1/auth/profile').set(authHeader(accessToken)).expect(200);

    const logout = await http()
      .post('/api/v1/auth/logout')
      .set(authHeader(accessToken))
      .send({ refreshToken })
      .expect(200);
    expect(logout.body.success).toBe(true);

    await http().get('/api/v1/auth/profile').set(authHeader(accessToken)).expect(401);
    await http().post('/api/v1/auth/refresh').send({ refreshToken }).expect(401);

    const logoutAudit = await dataSource.query<AuditRow[]>(
      'SELECT action, metadata FROM audit_logs WHERE user_id = ? AND action = ?',
      [targetUserId, 'AUTH_LOGOUT'],
    );
    expect(logoutAudit).toHaveLength(1);
  });

  it('rechaza credenciales inválidas y registra el fallo en auditoría', async () => {
    const response = await http()
      .post('/api/v1/auth/login')
      .send({ identifier: 'residente@playahonda.test', password: 'ClaveIncorrecta123!' })
      .expect(401);
    expect(response.body).toMatchObject({ success: false, statusCode: 401 });
    expect(response.body.message).toBe('Credenciales inválidas.');

    const failedRows = await dataSource.query<AuditRow[]>(
      'SELECT action, metadata FROM audit_logs WHERE action = ? AND id > ?',
      ['AUTH_LOGIN_FAILED', maxAuditId],
    );
    expect(failedRows.some((row) => metadataReason(row.metadata) === 'invalid_credentials')).toBe(
      true,
    );
  });

  it('protege las rutas por defecto y aplica permisos según el rol', async () => {
    const anonymous = await http().get('/api/v1/users').expect(401);
    expect(anonymous.body).toMatchObject({ success: false, statusCode: 401 });

    const residentLogin = await http()
      .post('/api/v1/auth/login')
      .send({ identifier: 'residente@playahonda.test', password: DEMO_PASSWORD })
      .expect(200);
    const residentToken = String(residentLogin.body.data.accessToken);
    const residentId = Number(residentLogin.body.data.user.id);
    trackAccessToken(residentToken);

    const residentBefore = await dataSource.query<Array<{ phone: string | null }>>(
      'SELECT phone FROM users WHERE id = ?',
      [residentId],
    );
    const originalPhone = residentBefore[0]?.phone ?? null;

    const me = await http()
      .get('/api/v1/users/me')
      .set(authHeader(residentToken))
      .expect(200);
    expect(me.body.data).toMatchObject({
      email: 'residente@playahonda.test',
      role: { code: 'RESIDENT' },
    });

    const usersList = await http()
      .get('/api/v1/users')
      .set(authHeader(residentToken))
      .expect(403);
    expect(usersList.body).toMatchObject({ success: false, statusCode: 403 });

    await http().get('/api/v1/roles').set(authHeader(residentToken)).expect(403);
    await http()
      .patch(`/api/v1/users/${targetUserId}/status`)
      .set(authHeader(residentToken))
      .send({ status: 'SUSPENDED' })
      .expect(403);
    await http()
      .patch(`/api/v1/users/${targetUserId}/role`)
      .set(authHeader(residentToken))
      .send({ roleCode: 'ADMIN' })
      .expect(403);

    // Un residente puede editar su propio perfil pero no campos sensibles.
    const profileUpdate = await http()
      .patch('/api/v1/users/me')
      .set(authHeader(residentToken))
      .send({ phone: '988777666' })
      .expect(200);
    expect(profileUpdate.body.data.phone).toBe('988777666');
    // Restaurar el teléfono original de la semilla.
    await dataSource.query('UPDATE users SET phone = ? WHERE id = ?', [originalPhone, residentId]);

    await http()
      .patch('/api/v1/users/me')
      .set(authHeader(residentToken))
      .send({ status: 'ACTIVE' })
      .expect(400);

    const adminLogin = await http()
      .post('/api/v1/auth/login')
      .send({ identifier: 'admin@playahonda.test', password: DEMO_PASSWORD })
      .expect(200);
    adminToken = String(adminLogin.body.data.accessToken);
    trackAccessToken(adminToken);

    // ADMIN tiene users.read/users.manage pero no roles.manage.
    await http().get('/api/v1/users').set(authHeader(adminToken)).expect(200);
    await http().get('/api/v1/roles').set(authHeader(adminToken)).expect(200);
    await http().get('/api/v1/permissions').set(authHeader(adminToken)).expect(403);
    await http()
      .post('/api/v1/roles')
      .set(authHeader(adminToken))
      .send({ code: `E2E_ADMIN_${Date.now()}`, name: 'No permitido' })
      .expect(403);
    await http()
      .patch(`/api/v1/users/${targetUserId}/role`)
      .set(authHeader(adminToken))
      .send({ roleCode: 'STAFF' })
      .expect(403);
  });

  it('permite al superadministrador listar usuarios, consultar permisos y gestionar roles', async () => {
    const list = await http()
      .get('/api/v1/users')
      .query({ search: pendingEmail, role: 'RESIDENT', status: 'ACTIVE', page: 1, limit: 10 })
      .set(authHeader(adminToken))
      .expect(200);
    expect(list.body.data.meta).toMatchObject({ page: 1, limit: 10, total: 1, totalPages: 1 });
    expect(list.body.data.items[0]).toMatchObject({ id: targetUserId, email: pendingEmail });
    expect(JSON.stringify(list.body)).not.toContain('passwordHash');

    const detail = await http()
      .get(`/api/v1/users/${targetUserId}`)
      .set(authHeader(adminToken))
      .expect(200);
    expect(detail.body.data).toMatchObject({ id: targetUserId, role: { code: 'RESIDENT' } });

    const permissions = await http()
      .get('/api/v1/permissions')
      .set(authHeader(superadminToken))
      .expect(200);
    expect(permissions.body.data.length).toBeGreaterThanOrEqual(29);
    expect(
      (permissions.body.data as Array<{ code: string }>).some(
        (permission) => permission.code === 'roles.manage',
      ),
    ).toBe(true);

    const roles = await http()
      .get('/api/v1/roles')
      .set(authHeader(superadminToken))
      .expect(200);
    const baseRoles = roles.body.data as Array<{ id: number; code: string; isSystem: boolean }>;
    const superadminRole = baseRoles.find((role) => role.code === 'SUPERADMIN');
    expect(superadminRole?.isSystem).toBe(true);
    expect(baseRoles.filter((role) => role.isSystem)).toHaveLength(5);

    const created = await http()
      .post('/api/v1/roles')
      .set(authHeader(superadminToken))
      .send({
        code: roleCode,
        name: 'Rol de prueba e2e',
        description: 'Rol configurable de prueba.',
        permissionCodes: ['news.read'],
      })
      .expect(201);
    roleId = Number(created.body.data.id);
    expect(created.body.data).toMatchObject({
      code: roleCode,
      name: 'Rol de prueba e2e',
      isSystem: false,
      permissions: ['news.read'],
    });

    await http()
      .post('/api/v1/roles')
      .set(authHeader(superadminToken))
      .send({ code: roleCode, name: 'Duplicado' })
      .expect(409);

    const updated = await http()
      .patch(`/api/v1/roles/${roleId}`)
      .set(authHeader(superadminToken))
      .send({ name: 'Rol de prueba actualizado', description: null })
      .expect(200);
    expect(updated.body.data).toMatchObject({
      code: roleCode,
      name: 'Rol de prueba actualizado',
      description: null,
    });

    const permissionsUpdated = await http()
      .put(`/api/v1/roles/${roleId}/permissions`)
      .set(authHeader(superadminToken))
      .send({ permissionCodes: ['uploads.create', 'news.read'] })
      .expect(200);
    expect(permissionsUpdated.body.data.permissions).toEqual(['news.read', 'uploads.create']);

    await http()
      .put(`/api/v1/roles/${roleId}/permissions`)
      .set(authHeader(superadminToken))
      .send({ permissionCodes: ['permiso.inexistente'] })
      .expect(400);

    if (superadminRole) {
      await http()
        .patch(`/api/v1/roles/${superadminRole.id}`)
        .set(authHeader(superadminToken))
        .send({ name: 'No permitido' })
        .expect(400);
      await http()
        .delete(`/api/v1/roles/${superadminRole.id}`)
        .set(authHeader(superadminToken))
        .expect(400);
    }

    const legacyRole = baseRoles.find((role) => role.code === 'RESIDENT');
    if (legacyRole) {
      await http()
        .delete(`/api/v1/roles/${legacyRole.id}`)
        .set(authHeader(superadminToken))
        .expect(400);
    }

    await http()
      .patch(`/api/v1/users/${superadminId}/role`)
      .set(authHeader(superadminToken))
      .send({ roleCode: 'ADMIN' })
      .expect(400);
    await http()
      .patch(`/api/v1/users/${superadminId}/status`)
      .set(authHeader(superadminToken))
      .send({ status: 'SUSPENDED' })
      .expect(400);

    const assigned = await http()
      .patch(`/api/v1/users/${targetUserId}/role`)
      .set(authHeader(superadminToken))
      .send({ roleCode })
      .expect(200);
    expect(assigned.body.data.role.code).toBe(roleCode);

    await http()
      .delete(`/api/v1/roles/${roleId}`)
      .set(authHeader(superadminToken))
      .expect(409);

    const restored = await http()
      .patch(`/api/v1/users/${targetUserId}/role`)
      .set(authHeader(superadminToken))
      .send({ roleCode: 'RESIDENT' })
      .expect(200);
    expect(restored.body.data.role.code).toBe('RESIDENT');

    const deleted = await http()
      .delete(`/api/v1/roles/${roleId}`)
      .set(authHeader(superadminToken))
      .expect(200);
    expect(deleted.body.data).toBeNull();

    const auditRows = await dataSource.query<AuditRow[]>(
      'SELECT action, metadata FROM audit_logs WHERE id > ? AND module IN (?, ?)',
      [maxAuditId, 'users', 'roles'],
    );
    const actions = auditRows.map((row) => row.action);
    expect(actions).toEqual(
      expect.arrayContaining([
        'USER_ROLE_CHANGED',
        'ROLE_CREATED',
        'ROLE_UPDATED',
        'ROLE_PERMISSIONS_UPDATED',
        'ROLE_DELETED',
      ]),
    );
  });

  it('al suspender una cuenta revoca sus sesiones y bloquea el login', async () => {
    const login = await http()
      .post('/api/v1/auth/login')
      .send({ identifier: pendingEmail, password: DEMO_PASSWORD })
      .expect(200);
    const accessToken = String(login.body.data.accessToken);
    trackAccessToken(accessToken);

    const suspended = await http()
      .patch(`/api/v1/users/${targetUserId}/status`)
      .set(authHeader(superadminToken))
      .send({ status: 'SUSPENDED' })
      .expect(200);
    expect(suspended.body.data.status).toBe('SUSPENDED');

    await http().get('/api/v1/auth/profile').set(authHeader(accessToken)).expect(401);

    const blocked = await http()
      .post('/api/v1/auth/login')
      .send({ identifier: pendingEmail, password: DEMO_PASSWORD })
      .expect(403);
    expect(String(blocked.body.message)).toContain('no está activa');

    const reactivated = await http()
      .patch(`/api/v1/users/${targetUserId}/status`)
      .set(authHeader(superadminToken))
      .send({ status: 'ACTIVE' })
      .expect(200);
    expect(reactivated.body.data.status).toBe('ACTIVE');

    const audits = await dataSource.query<AuditRow[]>(
      'SELECT action, metadata FROM audit_logs WHERE entity_type = ? AND entity_id = ? AND action = ?',
      ['User', targetUserId, 'USER_STATUS_CHANGED'],
    );
    expect(audits.length).toBeGreaterThanOrEqual(3);
  });

  it('gestiona recuperación de contraseña sin revelar existencia y revoca sesiones al restablecer', async () => {
    const known = await http()
      .post('/api/v1/auth/forgot-password')
      .send({ email: pendingEmail })
      .expect(200);
    const unknown = await http()
      .post('/api/v1/auth/forgot-password')
      .send({ email: `e2e.auth.unknown.${suffix}@example.test` })
      .expect(200);
    expect(known.body.message).toBe(unknown.body.message);
    expect(known.body.data).toBeNull();

    const resetRows = await dataSource.query<
      Array<{ token_hash: string; expires_at: Date; used_at: Date | null }>
    >('SELECT token_hash, expires_at, used_at FROM password_reset_tokens WHERE user_id = ?', [
      targetUserId,
    ]);
    expect(resetRows.length).toBeGreaterThanOrEqual(1);
    expect(resetRows[0]?.token_hash).toHaveLength(64);
    expect(new Date(resetRows[0]?.expires_at ?? 0).getTime()).toBeGreaterThan(Date.now());
    expect(resetRows[0]?.used_at).toBeNull();

    await http()
      .post('/api/v1/auth/reset-password')
      .send({ token: 'token-invalido', newPassword: NEW_PASSWORD })
      .expect(400);

    const login = await http()
      .post('/api/v1/auth/login')
      .send({ identifier: pendingEmail, password: DEMO_PASSWORD })
      .expect(200);
    const accessToken = String(login.body.data.accessToken);
    const refreshToken = String(login.body.data.refreshToken);
    trackAccessToken(accessToken);

    const rawToken = randomBytes(24).toString('hex');
    await dataSource.query(
      `INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, used_at, created_at)
       VALUES (UUID(), ?, ?, DATE_ADD(NOW(), INTERVAL 1 HOUR), NULL, NOW())`,
      [targetUserId, sha256Hex(rawToken)],
    );

    const beforeReset = await dataSource.query<Array<{ password_hash: string }>>(
      'SELECT password_hash FROM users WHERE id = ?',
      [targetUserId],
    );
    const oldHash = String(beforeReset[0]?.password_hash ?? '');

    const reset = await http()
      .post('/api/v1/auth/reset-password')
      .send({ token: rawToken, newPassword: NEW_PASSWORD })
      .expect(200);
    expect(reset.body.success).toBe(true);

    const afterReset = await dataSource.query<Array<{ password_hash: string }>>(
      'SELECT password_hash FROM users WHERE id = ?',
      [targetUserId],
    );
    const newHash = String(afterReset[0]?.password_hash ?? '');
    expect(newHash).not.toBe(oldHash);
    expect(newHash.startsWith('$argon2id$')).toBe(true);
    expect(await argon2.verify(newHash, NEW_PASSWORD)).toBe(true);
    expect(await argon2.verify(newHash, DEMO_PASSWORD)).toBe(false);

    await http().get('/api/v1/auth/profile').set(authHeader(accessToken)).expect(401);
    await http().post('/api/v1/auth/refresh').send({ refreshToken }).expect(401);

    await http()
      .post('/api/v1/auth/reset-password')
      .send({ token: rawToken, newPassword: 'OtraClave789!' })
      .expect(400);

    const resetAudit = await dataSource.query<AuditRow[]>(
      'SELECT action, metadata FROM audit_logs WHERE user_id = ? AND action IN (?, ?)',
      [targetUserId, 'AUTH_PASSWORD_RESET_REQUESTED', 'AUTH_PASSWORD_RESET'],
    );
    const actions = resetAudit.map((row) => row.action);
    expect(actions).toEqual(
      expect.arrayContaining(['AUTH_PASSWORD_RESET_REQUESTED', 'AUTH_PASSWORD_RESET']),
    );
  });
});
