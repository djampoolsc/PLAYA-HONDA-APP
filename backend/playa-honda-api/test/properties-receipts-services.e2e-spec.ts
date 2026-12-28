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
import { OriginalReceiptsQueryService } from '../src/integrations/original-database/original-receipts-query.service.js';
import { OriginalServicesQueryService } from '../src/integrations/original-database/original-services-query.service.js';

interface OwnerPropertyRow {
  codigo: string;
  id_propietario: number;
  documento: string;
}

interface JwtPayload {
  sid: string;
}

interface AuditRow {
  action: string;
}

const DEMO_PASSWORD = 'DemoPass123!';

function decodeJwt(token: string): JwtPayload {
  const segment = token.split('.')[1] ?? '';
  return JSON.parse(Buffer.from(segment, 'base64url').toString('utf8')) as JwtPayload;
}

function authHeader(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

describe('Propiedades, recibos, agua y electricidad (e2e)', () => {
  let app: NestExpressApplication;
  let dataSource: DataSource;
  let originalDatabase: OriginalDatabaseService;
  let originalReceipts: OriginalReceiptsQueryService;
  let originalServices: OriginalServicesQueryService;

  const suffix = `${Date.now()}_${Math.floor(Math.random() * 10_000)}`;
  const residentEmail = `e2e.props.resident.${suffix}@example.test`;
  const targetEmail = `e2e.props.target.${suffix}@example.test`;
  const trackedSessionIds = new Set<string>();

  let sample!: OwnerPropertyRow;
  let other!: OwnerPropertyRow;
  let roleId = 0;
  let residentUserId = 0;
  let targetUserId = 0;
  let adminId = 0;
  let adminToken = '';
  let residentToken = '';
  let residentLinkId = 0;
  let targetLinkId = 0;
  let maxAuditId = 0;
  let sampleReceiptId = '';

  const http = (): ReturnType<typeof request> => request(app.getHttpServer());

  function trackAccessToken(accessToken: string): void {
    trackedSessionIds.add(decodeJwt(accessToken).sid);
  }

  async function createTempUser(email: string, dni: string): Promise<number> {
    const passwordHash = await argon2.hash(DEMO_PASSWORD, { type: argon2.argon2id });
    await dataSource.query(
      `INSERT INTO users
         (role_id, first_name, last_name, dni, email, phone, password_hash, status,
          last_login_at, created_at, updated_at)
       VALUES (?, 'Prueba', 'E2E Fase 5', ?, ?, NULL, ?, 'ACTIVE', NULL, NOW(), NOW())`,
      [roleId, dni, email, passwordHash],
    );
    const rows = await dataSource.query<Array<{ id: number }>>(
      'SELECT id FROM users WHERE email = ?',
      [email],
    );
    const id = Number(rows[0]?.id ?? 0);
    if (!id) {
      throw new Error('No se pudo crear el usuario temporal de la prueba.');
    }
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
    originalReceipts = app.get(OriginalReceiptsQueryService);
    originalServices = app.get(OriginalServicesQueryService);

    // Limpieza defensiva de ejecuciones anteriores interrumpidas.
    await dataSource.query("DELETE FROM users WHERE email LIKE 'e2e.props.%@example.test'");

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
          AND EXISTS (
            SELECT 1 FROM Cuotas c
             WHERE c.codigo = pr.codigo
               AND LOWER(TRIM(COALESCE(c.oculto, ''))) <> 'si'
          )
          AND EXISTS (
            SELECT 1 FROM Servicios s
             WHERE s.codigo = pr.codigo
               AND s.agua_lectura_final IS NOT NULL
               AND s.luz_lectura_final IS NOT NULL
          )
        ORDER BY pr.codigo
        LIMIT 100`,
    );
    const free = candidates.filter((row) => !appDnis.has(row.documento.trim()));
    const first = free[0];
    const second = first
      ? free.find(
          (row) =>
            row.documento.trim() !== first.documento.trim() &&
            row.id_propietario !== first.id_propietario,
        )
      : undefined;
    if (!first || !second) {
      throw new Error(
        'No hay dos propiedades activas con recibos y lecturas libres para la prueba e2e.',
      );
    }
    sample = first;
    other = second;

    residentUserId = await createTempUser(residentEmail, sample.documento.trim());
    targetUserId = await createTempUser(targetEmail, other.documento.trim());

    const adminLogin = await http()
      .post('/api/v1/auth/login')
      .send({ identifier: 'admin@playahonda.test', password: DEMO_PASSWORD })
      .expect(200);
    adminToken = String(adminLogin.body.data.accessToken);
    adminId = Number(adminLogin.body.data.user.id);
    trackAccessToken(adminToken);

    const residentLogin = await http()
      .post('/api/v1/auth/login')
      .send({ identifier: residentEmail, password: DEMO_PASSWORD })
      .expect(200);
    residentToken = String(residentLogin.body.data.accessToken);
    trackAccessToken(residentToken);
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.query('DELETE FROM audit_logs WHERE id > ?', [maxAuditId]);
      for (const sessionId of trackedSessionIds) {
        await dataSource.query('DELETE FROM sessions WHERE id = ?', [sessionId]);
      }
      // Los vínculos y sesiones de los usuarios temporales se eliminan en cascada.
      await dataSource.query("DELETE FROM users WHERE email LIKE 'e2e.props.%@example.test'");
    }
    await app?.close();
  });

  it('vincula usuarios con propiedades y consulta propietarios autorizados', async () => {
    const created = await http()
      .post('/api/v1/properties/links')
      .set(authHeader(adminToken))
      .send({ userId: residentUserId, propertyCode: sample.codigo })
      .expect(201);

    residentLinkId = Number(created.body.data.id);
    expect(created.body.data).toMatchObject({
      userId: residentUserId,
      propertyCode: sample.codigo,
      originalOwnerId: Number(sample.id_propietario),
      status: 'VERIFIED',
      verificationMethod: 'ADMIN_REVIEW',
      reviewedByUserId: adminId,
      user: { id: residentUserId, email: residentEmail },
      property: { codigo: sample.codigo },
    });
    expect(JSON.stringify(created.body)).not.toContain('passwordHash');

    await http()
      .post('/api/v1/properties/links')
      .set(authHeader(adminToken))
      .send({ userId: residentUserId, propertyCode: sample.codigo })
      .expect(409);

    const second = await http()
      .post('/api/v1/properties/links')
      .set(authHeader(adminToken))
      .send({ userId: targetUserId, propertyCode: other.codigo })
      .expect(201);
    targetLinkId = Number(second.body.data.id);

    // El documento del residente no corresponde al propietario de la otra propiedad.
    await http()
      .post('/api/v1/properties/links')
      .set(authHeader(adminToken))
      .send({ userId: residentUserId, propertyCode: other.codigo })
      .expect(400);

    await http()
      .post('/api/v1/properties/links')
      .set(authHeader(adminToken))
      .send({ userId: residentUserId, propertyCode: 'NO-EXISTE-999' })
      .expect(400);
    await http()
      .post('/api/v1/properties/links')
      .set(authHeader(adminToken))
      .send({ userId: 999_999_999, propertyCode: sample.codigo })
      .expect(404);
    await http()
      .post('/api/v1/properties/links')
      .set(authHeader(adminToken))
      .send({ userId: residentUserId })
      .expect(400);

    await http()
      .get('/api/v1/properties/links')
      .set(authHeader(residentToken))
      .expect(403);

    const links = await http()
      .get('/api/v1/properties/links')
      .query({ propertyCode: sample.codigo, status: 'VERIFIED', userId: residentUserId, limit: 10 })
      .set(authHeader(adminToken))
      .expect(200);
    expect(links.body.data.meta.total).toBe(1);
    expect(links.body.data.items[0]).toMatchObject({
      id: residentLinkId,
      userId: residentUserId,
      propertyCode: sample.codigo,
      status: 'VERIFIED',
    });
    expect(JSON.stringify(links.body)).not.toContain('passwordHash');

    const owners = await http()
      .get(`/api/v1/properties/${encodeURIComponent(sample.codigo)}/owners`)
      .set(authHeader(adminToken))
      .expect(200);
    expect(owners.body.data).toMatchObject({
      propertyCode: sample.codigo,
      property: { codigo: sample.codigo },
    });
    expect(owners.body.data.owners).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          linkId: residentLinkId,
          userId: residentUserId,
          status: 'ACTIVE',
        }),
      ]),
    );
    expect(JSON.stringify(owners.body)).not.toContain('passwordHash');

    const revoked = await http()
      .delete(`/api/v1/properties/links/${targetLinkId}`)
      .set(authHeader(adminToken))
      .expect(200);
    expect(revoked.body.data).toMatchObject({
      id: targetLinkId,
      status: 'REVOKED',
      propertyCode: other.codigo,
    });
    expect(revoked.body.data.reviewedAt).toBeTruthy();

    // Revocar de nuevo es idempotente.
    const revokedAgain = await http()
      .delete(`/api/v1/properties/links/${targetLinkId}`)
      .set(authHeader(adminToken))
      .expect(200);
    expect(revokedAgain.body.data.status).toBe('REVOKED');

    const otherOwners = await http()
      .get(`/api/v1/properties/${encodeURIComponent(other.codigo)}/owners`)
      .set(authHeader(adminToken))
      .expect(200);
    expect(
      (otherOwners.body.data.owners as Array<{ userId: number }>).some(
        (owner) => owner.userId === targetUserId,
      ),
    ).toBe(false);

    const audits = await dataSource.query<AuditRow[]>(
      'SELECT action FROM audit_logs WHERE id > ? AND module = ?',
      [maxAuditId, 'properties'],
    );
    const actions = audits.map((row) => row.action);
    expect(actions).toEqual(
      expect.arrayContaining(['PROPERTY_LINK_CREATED', 'PROPERTY_LINK_REVOKED']),
    );
  });

  it('lista y consulta propiedades según el alcance del rol', async () => {
    const rawCount = await originalDatabase.queryReadOnly<Array<{ total: number | string }>>(
      'SELECT COUNT(*) AS total FROM Propiedades',
    );
    const expectedTotal = Number(rawCount[0]?.total ?? 0);

    const rawFirst = await originalDatabase.queryReadOnly<Array<{ codigo: string }>>(
      'SELECT codigo FROM Propiedades ORDER BY codigo ASC LIMIT 1',
    );

    const all = await http()
      .get('/api/v1/properties')
      .query({ limit: 5, page: 1 })
      .set(authHeader(adminToken))
      .expect(200);
    expect(all.body.data.meta).toMatchObject({ page: 1, limit: 5, total: expectedTotal });
    expect(all.body.data.items).toHaveLength(5);
    expect(all.body.data.items[0]).toMatchObject({
      codigo: rawFirst[0]?.codigo,
      propietario: { idPropietario: expect.any(Number), nombreCompleto: expect.any(String) },
    });
    expect(JSON.stringify(all.body)).not.toContain('passwordHash');

    const desc = await http()
      .get('/api/v1/properties')
      .query({ limit: 1, sortBy: 'code', order: 'desc' })
      .set(authHeader(adminToken))
      .expect(200);
    const rawLast = await originalDatabase.queryReadOnly<Array<{ codigo: string }>>(
      'SELECT codigo FROM Propiedades ORDER BY codigo DESC LIMIT 1',
    );
    expect(desc.body.data.items[0].codigo).toBe(rawLast[0]?.codigo);

    const filtered = await http()
      .get('/api/v1/properties')
      .query({ propertyCode: sample.codigo })
      .set(authHeader(adminToken))
      .expect(200);
    expect(filtered.body.data.meta.total).toBe(1);
    expect(filtered.body.data.items[0]).toMatchObject({
      codigo: sample.codigo,
      manzana: expect.any(String),
      lote: expect.any(String),
      departamento: expect.any(Number),
      partida: expect.any(String),
      cuotaSoles: expect.any(Number),
      cuotaInternet: expect.any(Number),
      status: 'Activa',
      propietario: {
        idPropietario: Number(sample.id_propietario),
        documento: sample.documento.trim(),
      },
    });
    expect(String(filtered.body.data.items[0].address)).toContain('Manzana');

    const noResults = await http()
      .get('/api/v1/properties')
      .query({ search: 'NO-EXISTE-XYZ-999' })
      .set(authHeader(adminToken))
      .expect(200);
    expect(noResults.body.data.meta.total).toBe(0);

    const residentList = await http()
      .get('/api/v1/properties')
      .query({ limit: 10 })
      .set(authHeader(residentToken))
      .expect(200);
    expect(residentList.body.data.meta.total).toBe(1);
    expect(residentList.body.data.items[0].codigo).toBe(sample.codigo);

    const residentDetail = await http()
      .get(`/api/v1/properties/${encodeURIComponent(sample.codigo)}`)
      .set(authHeader(residentToken))
      .expect(200);
    expect(residentDetail.body.data).toMatchObject({
      codigo: sample.codigo,
      propietario: { idPropietario: Number(sample.id_propietario) },
      vinculo: {
        id: residentLinkId,
        status: 'VERIFIED',
        verificationMethod: 'ADMIN_REVIEW',
      },
    });

    await http()
      .get(`/api/v1/properties/${encodeURIComponent(other.codigo)}`)
      .set(authHeader(residentToken))
      .expect(404);
    await http()
      .get('/api/v1/properties')
      .query({ propertyCode: other.codigo })
      .set(authHeader(residentToken))
      .expect(403);
    const residentSearch = await http()
      .get('/api/v1/properties')
      .query({ search: other.codigo })
      .set(authHeader(residentToken))
      .expect(200);
    expect(residentSearch.body.data.meta.total).toBe(0);

    await http()
      .get(`/api/v1/properties/${encodeURIComponent(other.codigo)}`)
      .set(authHeader(adminToken))
      .expect(200);
    await http()
      .get('/api/v1/properties/NO-EXISTE-999')
      .set(authHeader(adminToken))
      .expect(404);
    await http().get('/api/v1/properties').expect(401);
  });

  it('consulta recibos propios con filtros, orden, paginación y alcance', async () => {
    const expected = await originalReceipts.listReceiptsByPropertyCodes([sample.codigo], {
      limit: 1,
    });
    expect(expected.total).toBeGreaterThan(0);

    const list = await http()
      .get('/api/v1/receipts')
      .query({ propertyCode: sample.codigo, limit: 5, page: 1 })
      .set(authHeader(residentToken))
      .expect(200);
    expect(list.body.data.meta).toMatchObject({
      page: 1,
      limit: 5,
      total: expected.total,
    });
    expect(list.body.data.items.length).toBeLessThanOrEqual(5);
    expect(list.body.data.items.length).toBeGreaterThan(0);

    const first = list.body.data.items[0];
    sampleReceiptId = String(first.id);
    expect(first).toMatchObject({
      id: expect.stringMatching(/^\d+$/),
      number: `CUOTA-${String(first.id)}`,
      propertyCode: sample.codigo,
      amount: expect.any(Number),
      currency: expect.stringMatching(/^(PEN|USD)$/),
      status: expect.stringMatching(/^(pendiente|pagado|vencido)$/),
    });
    expect(['pendiente', 'pagado', 'vencido']).toContain(first.status);
    expect(JSON.stringify(list.body)).not.toContain('passwordHash');

    // La paginación no repite el primer recibo en la página siguiente.
    if (expected.total > 2) {
      const pageOne = await http()
        .get('/api/v1/receipts')
        .query({ propertyCode: sample.codigo, limit: 2, page: 1 })
        .set(authHeader(residentToken))
        .expect(200);
      const pageTwo = await http()
        .get('/api/v1/receipts')
        .query({ propertyCode: sample.codigo, limit: 2, page: 2 })
        .set(authHeader(residentToken))
        .expect(200);
      expect(pageTwo.body.data.items[0].id).not.toBe(pageOne.body.data.items[0].id);
    }

    // Los tres estados derivados suman el total de recibos de la propiedad.
    let statusSum = 0;
    for (const status of ['pagado', 'pendiente', 'vencido'] as const) {
      const filtered = await http()
        .get('/api/v1/receipts')
        .query({ propertyCode: sample.codigo, status, limit: 100 })
        .set(authHeader(residentToken))
        .expect(200);
      statusSum += Number(filtered.body.data.meta.total);
      expect(
        (filtered.body.data.items as Array<{ status: string }>).every(
          (item) => item.status === status,
        ),
      ).toBe(true);
    }
    expect(statusSum).toBe(expected.total);

    const period = String(first.issuedAt).slice(0, 7);
    const byPeriod = await http()
      .get('/api/v1/receipts')
      .query({ propertyCode: sample.codigo, period, limit: 100 })
      .set(authHeader(residentToken))
      .expect(200);
    expect(byPeriod.body.data.meta.total).toBeGreaterThan(0);
    expect(
      (byPeriod.body.data.items as Array<{ issuedAt: string }>).every(
        (item) => item.issuedAt.slice(0, 7) === period,
      ),
    ).toBe(true);

    const byCurrency = await http()
      .get('/api/v1/receipts')
      .query({ propertyCode: sample.codigo, currency: 'PEN', limit: 100 })
      .set(authHeader(residentToken))
      .expect(200);
    expect(
      (byCurrency.body.data.items as Array<{ currency: string }>).every(
        (item) => item.currency === 'PEN',
      ),
    ).toBe(true);

    const sorted = await http()
      .get('/api/v1/receipts')
      .query({ propertyCode: sample.codigo, sortBy: 'amount', order: 'asc', limit: 100 })
      .set(authHeader(residentToken))
      .expect(200);
    const amounts = (sorted.body.data.items as Array<{ amount: number }>).map(
      (item) => item.amount,
    );
    expect(amounts).toEqual([...amounts].sort((a, b) => a - b));

    const detail = await http()
      .get(`/api/v1/receipts/${sampleReceiptId}`)
      .set(authHeader(residentToken))
      .expect(200);
    expect(detail.body.data).toMatchObject({ id: sampleReceiptId, propertyCode: sample.codigo });

    await http()
      .get('/api/v1/receipts')
      .query({ propertyCode: other.codigo })
      .set(authHeader(residentToken))
      .expect(403);

    const otherReceiptRows = await originalDatabase.queryReadOnly<Array<{ id_cuota: number }>>(
      `SELECT c.id_cuota
         FROM Cuotas c
        WHERE c.codigo = ?
          AND LOWER(TRIM(COALESCE(c.oculto, ''))) <> 'si'
        ORDER BY c.id_cuota
        LIMIT 1`,
      [other.codigo],
    );
    if (otherReceiptRows[0]) {
      await http()
        .get(`/api/v1/receipts/${Number(otherReceiptRows[0].id_cuota)}`)
        .set(authHeader(residentToken))
        .expect(404);
    }

    const hiddenRows = await originalDatabase.queryReadOnly<Array<{ id_cuota: number }>>(
      "SELECT id_cuota FROM Cuotas WHERE LOWER(TRIM(COALESCE(oculto, ''))) = 'si' ORDER BY id_cuota LIMIT 1",
    );
    if (hiddenRows[0]) {
      await http()
        .get(`/api/v1/receipts/${Number(hiddenRows[0].id_cuota)}`)
        .set(authHeader(adminToken))
        .expect(404);
    }

    const adminList = await http()
      .get('/api/v1/receipts')
      .query({ limit: 3 })
      .set(authHeader(adminToken))
      .expect(200);
    expect(adminList.body.data.items).toHaveLength(3);
    expect(adminList.body.data.meta.total).toBeGreaterThanOrEqual(expected.total);

    const adminFiltered = await http()
      .get('/api/v1/receipts')
      .query({ propertyCode: sample.codigo, status: 'pagado', limit: 100 })
      .set(authHeader(adminToken))
      .expect(200);
    expect(
      (adminFiltered.body.data.items as Array<{ status: string; propertyCode: string }>).every(
        (item) => item.status === 'pagado' && item.propertyCode === sample.codigo,
      ),
    ).toBe(true);

    await http()
      .get('/api/v1/receipts/999999999')
      .set(authHeader(residentToken))
      .expect(404);
    await http()
      .get('/api/v1/receipts')
      .query({ status: 'invalido' })
      .set(authHeader(residentToken))
      .expect(400);
    await http()
      .get('/api/v1/receipts')
      .query({ period: '2026-13' })
      .set(authHeader(residentToken))
      .expect(400);
    await http().get('/api/v1/receipts').expect(401);
  });

  it('consulta lecturas de agua y electricidad con alcance y periodo', async () => {
    const expectedWater = await originalServices.listServiceReadingsByPropertyCodes(
      [sample.codigo],
      { utility: 'water', limit: 1 },
    );
    expect(expectedWater.total).toBeGreaterThan(0);

    const water = await http()
      .get('/api/v1/services/water')
      .query({ propertyCode: sample.codigo, limit: 5 })
      .set(authHeader(residentToken))
      .expect(200);
    expect(water.body.data.meta).toMatchObject({ total: expectedWater.total, page: 1, limit: 5 });
    expect(water.body.data.items.length).toBeGreaterThan(0);
    expect(
      (water.body.data.items as Array<{ utility: string; propertyCode: string }>).every(
        (item) => item.utility === 'water' && item.propertyCode === sample.codigo,
      ),
    ).toBe(true);

    const firstWater = water.body.data.items[0];
    expect(firstWater.id).toMatch(/^water-\d+$/);
    const rawWater = await originalServices.findServiceReadingById(
      Number(String(firstWater.id).slice('water-'.length)),
    );
    expect(rawWater).not.toBeNull();
    if (rawWater) {
      const previous = rawWater.water.readingStart ?? 0;
      const current =
        rawWater.water.readingEnd ?? round2(previous + (rawWater.water.consumption ?? 0));
      expect(firstWater.previousReading).toBe(previous);
      expect(firstWater.currentReading).toBe(current);
      expect(firstWater.consumption).toBe(
        rawWater.water.consumption ?? round2(current - previous),
      );
      expect(firstWater.readingDate).toBe(String(rawWater.readingDate ?? '').slice(0, 10));
      expect(firstWater.period).toEqual(expect.any(String));
      expect(firstWater.monthKey).toBe(String(firstWater.readingDate).slice(0, 7));
      expect(firstWater.status).toBe(
        rawWater.paidAt !== null || (rawWater.paidAmount ?? 0) > 0 ? 'validada' : 'pendiente',
      );
    }

    const expectedElectricity = await originalServices.listServiceReadingsByPropertyCodes(
      [sample.codigo],
      { utility: 'electricity', limit: 1 },
    );
    expect(expectedElectricity.total).toBeGreaterThan(0);

    const electricity = await http()
      .get('/api/v1/services/electricity')
      .query({ propertyCode: sample.codigo, limit: 5 })
      .set(authHeader(residentToken))
      .expect(200);
    expect(electricity.body.data.meta.total).toBe(expectedElectricity.total);
    expect(
      (electricity.body.data.items as Array<{ utility: string; propertyCode: string }>).every(
        (item) => item.utility === 'electricity' && item.propertyCode === sample.codigo,
      ),
    ).toBe(true);
    const firstElectricity = electricity.body.data.items[0];
    expect(firstElectricity.id).toMatch(/^electricity-\d+$/);

    const period = String(firstWater.monthKey);
    const byPeriod = await http()
      .get('/api/v1/services/water')
      .query({ propertyCode: sample.codigo, period, limit: 100 })
      .set(authHeader(residentToken))
      .expect(200);
    expect(byPeriod.body.data.meta.total).toBeGreaterThan(0);
    expect(
      (byPeriod.body.data.items as Array<{ monthKey: string }>).every(
        (item) => item.monthKey === period,
      ),
    ).toBe(true);

    const adminWater = await http()
      .get('/api/v1/services/water')
      .query({ limit: 3 })
      .set(authHeader(adminToken))
      .expect(200);
    expect(adminWater.body.data.items).toHaveLength(3);
    expect(adminWater.body.data.meta.total).toBeGreaterThanOrEqual(expectedWater.total);

    const sorted = await http()
      .get('/api/v1/services/electricity')
      .query({ sortBy: 'propertyCode', order: 'asc', limit: 100 })
      .set(authHeader(adminToken))
      .expect(200);
    const codes = (sorted.body.data.items as Array<{ propertyCode: string }>).map(
      (item) => item.propertyCode,
    );
    expect(codes).toEqual([...codes].sort((a, b) => a.localeCompare(b)));

    const expectedOther = await originalServices.listServiceReadingsByPropertyCodes(
      [other.codigo],
      { utility: 'electricity', limit: 1 },
    );
    expect(expectedOther.total).toBeGreaterThan(0);
    const adminOther = await http()
      .get('/api/v1/services/electricity')
      .query({ propertyCode: other.codigo, limit: 5 })
      .set(authHeader(adminToken))
      .expect(200);
    expect(adminOther.body.data.meta.total).toBe(expectedOther.total);
    expect(
      (adminOther.body.data.items as Array<{ propertyCode: string }>).every(
        (item) => item.propertyCode === other.codigo,
      ),
    ).toBe(true);

    await http()
      .get('/api/v1/services/water')
      .query({ propertyCode: other.codigo })
      .set(authHeader(residentToken))
      .expect(403);
    await http()
      .get('/api/v1/services/water')
      .query({ period: '2026-13' })
      .set(authHeader(residentToken))
      .expect(400);
    await http().get('/api/v1/services/water').expect(401);
  });

  it('un usuario sin vínculos no ve propiedades ni registros ajenos', async () => {
    const staffLogin = await http()
      .post('/api/v1/auth/login')
      .send({ identifier: 'staff@playahonda.test', password: DEMO_PASSWORD })
      .expect(200);
    const staffToken = String(staffLogin.body.data.accessToken);
    trackAccessToken(staffToken);

    const properties = await http()
      .get('/api/v1/properties')
      .query({ limit: 10 })
      .set(authHeader(staffToken))
      .expect(200);
    expect(properties.body.data.meta.total).toBe(0);
    expect(properties.body.data.items).toEqual([]);

    const receipts = await http()
      .get('/api/v1/receipts')
      .query({ limit: 10 })
      .set(authHeader(staffToken))
      .expect(200);
    expect(receipts.body.data.meta.total).toBe(0);
    expect(receipts.body.data.items).toEqual([]);

    const water = await http()
      .get('/api/v1/services/water')
      .query({ limit: 10 })
      .set(authHeader(staffToken))
      .expect(200);
    expect(water.body.data.meta.total).toBe(0);
    expect(water.body.data.items).toEqual([]);

    await http()
      .get(`/api/v1/properties/${encodeURIComponent(sample.codigo)}`)
      .set(authHeader(staffToken))
      .expect(404);
    await http()
      .get(`/api/v1/receipts/${sampleReceiptId}`)
      .set(authHeader(staffToken))
      .expect(404);
    await http()
      .get('/api/v1/services/water')
      .query({ propertyCode: sample.codigo })
      .set(authHeader(staffToken))
      .expect(403);
  });
});
