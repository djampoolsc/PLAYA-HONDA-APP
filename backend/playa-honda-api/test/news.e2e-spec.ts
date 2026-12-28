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

describe('Noticias y comunicados (e2e)', () => {
  let app: NestExpressApplication;
  let dataSource: DataSource;

  const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const token = `NEWS${suffix}`;
  const trackedSessionIds = new Set<string>();
  const createdNewsIds = new Set<number>();

  let adminToken = '';
  let staffToken = '';
  let residentToken = '';
  let securityToken = '';
  let staffId = 0;
  let maxAuditId = 0;

  let newsA: Record<string, unknown> & { id: number };
  let newsB: Record<string, unknown> & { id: number };
  let newsC: Record<string, unknown> & { id: number };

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

    adminToken = String((await login('admin@playahonda.test')).token);
    const staffLogin = await login('staff@playahonda.test');
    staffToken = String(staffLogin.token);
    staffId = Number(staffLogin.user.id);
    residentToken = String((await login('residente@playahonda.test')).token);
    securityToken = String((await login('seguridad@playahonda.test')).token);
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.query('DELETE FROM audit_logs WHERE id > ?', [maxAuditId]);
      for (const newsId of createdNewsIds) {
        await dataSource.query('DELETE FROM news WHERE id = ?', [newsId]);
      }
      for (const sessionId of trackedSessionIds) {
        await dataSource.query('DELETE FROM sessions WHERE id = ?', [sessionId]);
      }
    }
    await app?.close();
  });

  it('crea una noticia en borrador con contenido enriquecido y la oculta al público', async () => {
    const created = await http()
      .post('/api/v1/news')
      .set(authHeader(staffToken))
      .send({
        title: `A ${token} Piscina`,
        summary: 'Resumen inicial de prueba',
        content:
          '<h2>Mantenimiento</h2><p>Contenido <strong>enriquecido</strong>.</p><ul><li>Uno</li></ul>',
        imageUrl: 'https://cdn.example.test/noticias/piscina.jpg',
        category: 'MANTENIMIENTO',
        isFeatured: true,
      })
      .expect(201);

    expect(created.body.data).toMatchObject({
      title: `A ${token} Piscina`,
      summary: 'Resumen inicial de prueba',
      content:
        '<h2>Mantenimiento</h2><p>Contenido <strong>enriquecido</strong>.</p><ul><li>Uno</li></ul>',
      imageUrl: 'https://cdn.example.test/noticias/piscina.jpg',
      category: 'MANTENIMIENTO',
      authorUserId: staffId,
      author: { id: staffId, firstName: 'Personal', lastName: 'Demo' },
      status: 'DRAFT',
      isFeatured: true,
      publishedAt: null,
    });
    newsA = created.body.data as typeof newsA;
    createdNewsIds.add(newsA.id);
    expect(JSON.stringify(created.body)).not.toContain('passwordHash');

    const minimal = {
      title: `Permiso ${token}`,
      summary: 'Resumen',
      content: '<p>Contenido</p>',
      category: 'COMUNICADOS',
    };

    await http().post('/api/v1/news').set(authHeader(residentToken)).send(minimal).expect(403);
    await http().post('/api/v1/news').set(authHeader(securityToken)).send(minimal).expect(403);

    await http()
      .post('/api/v1/news')
      .set(authHeader(staffToken))
      .send({ ...minimal, content: '<p>Hola</p><script>alert(1)</script>' })
      .expect(400);
    await http()
      .post('/api/v1/news')
      .set(authHeader(staffToken))
      .send({ ...minimal, content: '<p onclick="alert(1)">Hola</p>' })
      .expect(400);
    await http()
      .post('/api/v1/news')
      .set(authHeader(staffToken))
      .send({ ...minimal, imageUrl: 'javascript:alert(1)' })
      .expect(400);
    await http()
      .post('/api/v1/news')
      .set(authHeader(staffToken))
      .send({ ...minimal, imageUrl: 'ftp://example.test/imagen.jpg' })
      .expect(400);
    await http()
      .post('/api/v1/news')
      .set(authHeader(staffToken))
      .send({ ...minimal, category: 'INVALIDA' })
      .expect(400);
    await http()
      .post('/api/v1/news')
      .set(authHeader(staffToken))
      .send({ ...minimal, status: 'INACTIVE' })
      .expect(400);
    await http()
      .post('/api/v1/news')
      .set(authHeader(staffToken))
      .send({ title: 'Sin resumen', content: '<p>Contenido</p>', category: 'COMUNICADOS' })
      .expect(400);

    const residentSearch = await http()
      .get('/api/v1/news')
      .query({ search: token })
      .set(authHeader(residentToken))
      .expect(200);
    expect(residentSearch.body.data.meta.total).toBe(0);
    expect(residentSearch.body.data.items).toEqual([]);

    await http()
      .get(`/api/v1/news/${newsA.id}`)
      .set(authHeader(residentToken))
      .expect(404);
    await http()
      .get(`/api/v1/news/${newsA.id}`)
      .set(authHeader(securityToken))
      .expect(404);

    const staffDrafts = await http()
      .get('/api/v1/news')
      .query({ status: 'DRAFT', search: token })
      .set(authHeader(staffToken))
      .expect(200);
    expect(staffDrafts.body.data.meta.total).toBe(1);
    expect(staffDrafts.body.data.items[0].id).toBe(newsA.id);

    const staffDetail = await http()
      .get(`/api/v1/news/${newsA.id}`)
      .set(authHeader(staffToken))
      .expect(200);
    expect(staffDetail.body.data.status).toBe('DRAFT');
    expect(JSON.stringify(staffDetail.body)).not.toContain('passwordHash');
  });

  it('publica, edita, destaca, despublica y aplica baja lógica', async () => {
    const published = await http()
      .patch(`/api/v1/news/${newsA.id}`)
      .set(authHeader(staffToken))
      .send({ status: 'PUBLISHED' })
      .expect(200);
    expect(published.body.data.status).toBe('PUBLISHED');
    expect(published.body.data.publishedAt).toBeTruthy();
    const firstPublishedAt = String(published.body.data.publishedAt);

    const publicList = await http()
      .get('/api/v1/news')
      .query({ search: token, limit: 100 })
      .set(authHeader(residentToken))
      .expect(200);
    expect(publicList.body.data.meta.total).toBe(1);
    expect(publicList.body.data.items[0]).toMatchObject({
      id: newsA.id,
      status: 'PUBLISHED',
    });
    expect(JSON.stringify(publicList.body)).not.toContain('passwordHash');

    const publicDetail = await http()
      .get(`/api/v1/news/${newsA.id}`)
      .set(authHeader(residentToken))
      .expect(200);
    expect(publicDetail.body.data.content).toContain('<strong>enriquecido</strong>');

    const featured = await http()
      .get('/api/v1/news')
      .query({ featured: 'true', search: token })
      .set(authHeader(residentToken))
      .expect(200);
    expect(featured.body.data.meta.total).toBe(1);

    const byCategory = await http()
      .get('/api/v1/news')
      .query({ category: 'MANTENIMIENTO', search: token })
      .set(authHeader(residentToken))
      .expect(200);
    expect(byCategory.body.data.meta.total).toBe(1);

    const otherCategory = await http()
      .get('/api/v1/news')
      .query({ category: 'EVENTOS', search: token })
      .set(authHeader(residentToken))
      .expect(200);
    expect(otherCategory.body.data.meta.total).toBe(0);

    await http()
      .get('/api/v1/news')
      .query({ status: 'DRAFT' })
      .set(authHeader(residentToken))
      .expect(403);
    await http()
      .get('/api/v1/news')
      .query({ status: 'INACTIVE' })
      .set(authHeader(residentToken))
      .expect(403);
    await http().get('/api/v1/news').expect(401);

    const edited = await http()
      .patch(`/api/v1/news/${newsA.id}`)
      .set(authHeader(staffToken))
      .send({
        title: `A ${token} Editada`,
        summary: 'Resumen editado',
        content: '<p>Contenido actualizado</p>',
        category: 'EVENTOS',
        isFeatured: false,
      })
      .expect(200);
    expect(edited.body.data).toMatchObject({
      title: `A ${token} Editada`,
      summary: 'Resumen editado',
      content: '<p>Contenido actualizado</p>',
      category: 'EVENTOS',
      isFeatured: false,
      status: 'PUBLISHED',
      publishedAt: firstPublishedAt,
    });

    const notFeatured = await http()
      .get('/api/v1/news')
      .query({ featured: 'true', search: token })
      .set(authHeader(residentToken))
      .expect(200);
    expect(notFeatured.body.data.meta.total).toBe(0);

    const reFeatured = await http()
      .patch(`/api/v1/news/${newsA.id}`)
      .set(authHeader(staffToken))
      .send({ isFeatured: true })
      .expect(200);
    expect(reFeatured.body.data.isFeatured).toBe(true);

    const deactivated = await http()
      .delete(`/api/v1/news/${newsA.id}`)
      .set(authHeader(staffToken))
      .expect(200);
    expect(deactivated.body.data.status).toBe('INACTIVE');
    expect(deactivated.body.data.publishedAt).toBeTruthy();
    expect(deactivated.body.data.isFeatured).toBe(true);

    await http()
      .get(`/api/v1/news/${newsA.id}`)
      .set(authHeader(residentToken))
      .expect(404);
    const afterDeletePublic = await http()
      .get('/api/v1/news')
      .query({ search: token })
      .set(authHeader(residentToken))
      .expect(200);
    expect(afterDeletePublic.body.data.meta.total).toBe(0);

    const inactiveList = await http()
      .get('/api/v1/news')
      .query({ status: 'INACTIVE', search: token })
      .set(authHeader(staffToken))
      .expect(200);
    expect(inactiveList.body.data.meta.total).toBe(1);
    expect(inactiveList.body.data.items[0].id).toBe(newsA.id);

    // La baja es idempotente y la fila sigue existiendo (no hay borrado físico).
    const deactivatedAgain = await http()
      .delete(`/api/v1/news/${newsA.id}`)
      .set(authHeader(staffToken))
      .expect(200);
    expect(deactivatedAgain.body.data.status).toBe('INACTIVE');
    const inactiveAgain = await http()
      .get('/api/v1/news')
      .query({ status: 'INACTIVE', search: token })
      .set(authHeader(staffToken))
      .expect(200);
    expect(inactiveAgain.body.data.meta.total).toBe(1);

    // Republicar actualiza la fecha y volver a borrador limpia publishedAt.
    const republished = await http()
      .patch(`/api/v1/news/${newsA.id}`)
      .set(authHeader(staffToken))
      .send({ status: 'PUBLISHED' })
      .expect(200);
    expect(republished.body.data.status).toBe('PUBLISHED');
    expect(new Date(String(republished.body.data.publishedAt)).getTime()).toBeGreaterThanOrEqual(
      new Date(firstPublishedAt).getTime(),
    );

    const backToDraft = await http()
      .patch(`/api/v1/news/${newsA.id}`)
      .set(authHeader(staffToken))
      .send({ status: 'DRAFT' })
      .expect(200);
    expect(backToDraft.body.data.status).toBe('DRAFT');
    expect(backToDraft.body.data.publishedAt).toBeNull();
    await http()
      .get(`/api/v1/news/${newsA.id}`)
      .set(authHeader(residentToken))
      .expect(404);

    const finalInactive = await http()
      .delete(`/api/v1/news/${newsA.id}`)
      .set(authHeader(staffToken))
      .expect(200);
    expect(finalInactive.body.data.status).toBe('INACTIVE');
  });

  it('filtra, ordena, pagina y respeta el alcance por rol', async () => {
    const createdB = await http()
      .post('/api/v1/news')
      .set(authHeader(staffToken))
      .send({
        title: `B ${token} Comunicado`,
        summary: 'Comunicado publicado',
        content: '<p>Comunicado <em>oficial</em>.</p>',
        imageUrl: '/uploads/news/comunicado.jpg',
        category: 'COMUNICADOS',
        status: 'PUBLISHED',
        isFeatured: true,
      })
      .expect(201);
    expect(createdB.body.data).toMatchObject({
      status: 'PUBLISHED',
      imageUrl: '/uploads/news/comunicado.jpg',
      isFeatured: true,
      authorUserId: staffId,
    });
    expect(createdB.body.data.publishedAt).toBeTruthy();
    newsB = createdB.body.data as typeof newsB;
    createdNewsIds.add(newsB.id);

    const createdC = await http()
      .post('/api/v1/news')
      .set(authHeader(staffToken))
      .send({
        title: `C ${token} Borrador`,
        summary: 'Borrador de seguridad',
        content: '<p>Borrador</p>',
        category: 'SEGURIDAD',
      })
      .expect(201);
    expect(createdC.body.data).toMatchObject({
      status: 'DRAFT',
      imageUrl: null,
      isFeatured: false,
      publishedAt: null,
    });
    newsC = createdC.body.data as typeof newsC;
    createdNewsIds.add(newsC.id);

    const publicSearch = await http()
      .get('/api/v1/news')
      .query({ search: token, limit: 100 })
      .set(authHeader(residentToken))
      .expect(200);
    expect(publicSearch.body.data.meta.total).toBe(1);
    expect(publicSearch.body.data.items[0]).toMatchObject({
      id: newsB.id,
      status: 'PUBLISHED',
    });

    const publicByCategory = await http()
      .get('/api/v1/news')
      .query({ category: 'COMUNICADOS', search: token })
      .set(authHeader(residentToken))
      .expect(200);
    expect(publicByCategory.body.data.meta.total).toBe(1);
    expect(publicByCategory.body.data.items[0].id).toBe(newsB.id);

    const publicFeatured = await http()
      .get('/api/v1/news')
      .query({ featured: 'true', search: token })
      .set(authHeader(residentToken))
      .expect(200);
    expect(publicFeatured.body.data.meta.total).toBe(1);
    expect(publicFeatured.body.data.items[0].id).toBe(newsB.id);

    await http()
      .get('/api/v1/news')
      .query({ status: 'INACTIVE', search: token })
      .set(authHeader(residentToken))
      .expect(403);

    const staffAll = await http()
      .get('/api/v1/news')
      .query({ search: token, limit: 100 })
      .set(authHeader(staffToken))
      .expect(200);
    expect(staffAll.body.data.meta.total).toBe(3);
    expect(
      (staffAll.body.data.items as Array<{ id: number }>)
        .map((item) => item.id)
        .sort((a, b) => a - b),
    ).toEqual([newsA.id, newsB.id, newsC.id].sort((a, b) => a - b));

    for (const [status, expectedId] of [
      ['DRAFT', newsC.id],
      ['INACTIVE', newsA.id],
      ['PUBLISHED', newsB.id],
    ] as const) {
      const filtered = await http()
        .get('/api/v1/news')
        .query({ search: token, status, limit: 100 })
        .set(authHeader(staffToken))
        .expect(200);
      expect(filtered.body.data.meta.total).toBe(1);
      expect(filtered.body.data.items[0].id).toBe(expectedId);
    }

    const staffFeatured = await http()
      .get('/api/v1/news')
      .query({ search: token, featured: 'true', limit: 100 })
      .set(authHeader(staffToken))
      .expect(200);
    expect(staffFeatured.body.data.meta.total).toBe(2);
    expect(
      (staffFeatured.body.data.items as Array<{ id: number }>)
        .map((item) => item.id)
        .sort((a, b) => a - b),
    ).toEqual([newsA.id, newsB.id].sort((a, b) => a - b));

    const staffNotFeatured = await http()
      .get('/api/v1/news')
      .query({ search: token, featured: 'false', limit: 100 })
      .set(authHeader(staffToken))
      .expect(200);
    expect(staffNotFeatured.body.data.meta.total).toBe(1);
    expect(staffNotFeatured.body.data.items[0].id).toBe(newsC.id);

    const asc = await http()
      .get('/api/v1/news')
      .query({ search: token, sortBy: 'title', order: 'asc', limit: 100 })
      .set(authHeader(staffToken))
      .expect(200);
    expect((asc.body.data.items as Array<{ title: string }>).map((item) => item.title)).toEqual([
      `A ${token} Editada`,
      `B ${token} Comunicado`,
      `C ${token} Borrador`,
    ]);

    const desc = await http()
      .get('/api/v1/news')
      .query({ search: token, sortBy: 'title', order: 'desc', limit: 100 })
      .set(authHeader(staffToken))
      .expect(200);
    expect((desc.body.data.items as Array<{ title: string }>).map((item) => item.title)).toEqual([
      `C ${token} Borrador`,
      `B ${token} Comunicado`,
      `A ${token} Editada`,
    ]);

    const pageOne = await http()
      .get('/api/v1/news')
      .query({ search: token, limit: 2, page: 1 })
      .set(authHeader(staffToken))
      .expect(200);
    const pageTwo = await http()
      .get('/api/v1/news')
      .query({ search: token, limit: 2, page: 2 })
      .set(authHeader(staffToken))
      .expect(200);
    expect(pageOne.body.data.meta).toMatchObject({ page: 1, limit: 2, total: 3 });
    expect(pageOne.body.data.items).toHaveLength(2);
    expect(pageTwo.body.data.items).toHaveLength(1);
    expect(
      (pageTwo.body.data.items as Array<{ id: number }>)[0]?.id,
    ).not.toBe((pageOne.body.data.items as Array<{ id: number }>)[0]?.id);

    const adminAll = await http()
      .get('/api/v1/news')
      .query({ search: token, limit: 100 })
      .set(authHeader(adminToken))
      .expect(200);
    expect(adminAll.body.data.meta.total).toBe(3);

    // Despublicar a borrador oculta la noticia; republicar la muestra otra vez.
    const unpublished = await http()
      .patch(`/api/v1/news/${newsB.id}`)
      .set(authHeader(staffToken))
      .send({ status: 'DRAFT' })
      .expect(200);
    expect(unpublished.body.data).toMatchObject({ status: 'DRAFT', publishedAt: null });

    const hiddenAgain = await http()
      .get('/api/v1/news')
      .query({ search: token })
      .set(authHeader(residentToken))
      .expect(200);
    expect(hiddenAgain.body.data.meta.total).toBe(0);

    const republished = await http()
      .patch(`/api/v1/news/${newsB.id}`)
      .set(authHeader(staffToken))
      .send({ status: 'PUBLISHED' })
      .expect(200);
    expect(republished.body.data.status).toBe('PUBLISHED');
    expect(republished.body.data.publishedAt).toBeTruthy();

    const visibleAgain = await http()
      .get('/api/v1/news')
      .query({ search: token })
      .set(authHeader(residentToken))
      .expect(200);
    expect(visibleAgain.body.data.meta.total).toBe(1);
    expect(visibleAgain.body.data.items[0].id).toBe(newsB.id);

    // Quitar la imagen principal.
    const withoutImage = await http()
      .patch(`/api/v1/news/${newsB.id}`)
      .set(authHeader(staffToken))
      .send({ imageUrl: null })
      .expect(200);
    expect(withoutImage.body.data.imageUrl).toBeNull();

    await http()
      .patch(`/api/v1/news/${newsC.id}`)
      .set(authHeader(staffToken))
      .send({ status: 'DELETED' })
      .expect(400);
    await http()
      .patch(`/api/v1/news/${newsC.id}`)
      .set(authHeader(staffToken))
      .send({})
      .expect(400);
    await http()
      .patch('/api/v1/news/999999999')
      .set(authHeader(staffToken))
      .send({ title: 'No existe' })
      .expect(404);
    await http()
      .delete('/api/v1/news/999999999')
      .set(authHeader(staffToken))
      .expect(404);
    await http()
      .get('/api/v1/news/abc')
      .set(authHeader(staffToken))
      .expect(400);
    await http()
      .get('/api/v1/news/999999999')
      .set(authHeader(staffToken))
      .expect(404);

    const audits = await dataSource.query<Array<{ action: string }>>(
      "SELECT action FROM audit_logs WHERE id > ? AND module = 'news'",
      [maxAuditId],
    );
    const actions = audits.map((row) => row.action);
    expect(actions).toEqual(
      expect.arrayContaining([
        'NEWS_CREATED',
        'NEWS_UPDATED',
        'NEWS_PUBLISHED',
        'NEWS_UNPUBLISHED',
        'NEWS_DEACTIVATED',
      ]),
    );
  });
});
