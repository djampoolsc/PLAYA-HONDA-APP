import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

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
const MAX_FILE_SIZE = 2048;
const PAST_DATE = '2026-12-20T10:00:00.000Z';

function decodeJwt(token: string): JwtPayload {
  const segment = token.split('.')[1] ?? '';
  return JSON.parse(Buffer.from(segment, 'base64url').toString('utf8')) as JwtPayload;
}

function authHeader(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

describe('Subida de archivos y evidencias (e2e)', () => {
  let app: NestExpressApplication;
  let dataSource: DataSource;

  const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const previousUploadDir = process.env.UPLOAD_DIR;
  const previousMaxSize = process.env.UPLOAD_MAX_SIZE_BYTES;
  let tempUploadDir = '';

  const trackedSessionIds = new Set<string>();
  const createdUploadIds = new Set<number>();
  const createdComplaintIds = new Set<number>();
  const createdObservationIds = new Set<number>();
  const createdSuggestionIds = new Set<number>();
  const createdIncidentIds = new Set<number>();

  let residentToken = '';
  let adminToken = '';
  let staffToken = '';
  let securityToken = '';
  let maxAuditId = 0;

  const jpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
  const pngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const pdfBuffer = Buffer.from('%PDF-1.4 prueba');
  const oversizedBuffer = Buffer.alloc(MAX_FILE_SIZE + 512, 1);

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
    tempUploadDir = await mkdtemp(path.join(tmpdir(), 'playa-honda-uploads-'));
    process.env.UPLOAD_DIR = tempUploadDir;
    process.env.UPLOAD_MAX_SIZE_BYTES = String(MAX_FILE_SIZE);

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

    residentToken = String((await login('residente@playahonda.test')).token);
    const adminLogin = await login('admin@playahonda.test');
    adminToken = String(adminLogin.token);
    staffToken = String((await login('staff@playahonda.test')).token);
    securityToken = String((await login('seguridad@playahonda.test')).token);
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
      for (const id of createdIncidentIds) {
        await dataSource.query('DELETE FROM incidents WHERE id = ?', [id]);
      }
      for (const id of createdUploadIds) {
        await dataSource.query('DELETE FROM uploads WHERE id = ?', [id]);
      }
      for (const sessionId of trackedSessionIds) {
        await dataSource.query('DELETE FROM sessions WHERE id = ?', [sessionId]);
      }
    }
    await app?.close();
    if (tempUploadDir) {
      await rm(tempUploadDir, { recursive: true, force: true });
    }
    if (previousUploadDir === undefined) {
      delete process.env.UPLOAD_DIR;
    } else {
      process.env.UPLOAD_DIR = previousUploadDir;
    }
    if (previousMaxSize === undefined) {
      delete process.env.UPLOAD_MAX_SIZE_BYTES;
    } else {
      process.env.UPLOAD_MAX_SIZE_BYTES = previousMaxSize;
    }
  });

  it('sube archivos, los descarga con control de acceso y los adjunta como evidencias', async () => {
    // Subida de imagen por un residente.
    const uploaded = await http()
      .post('/api/v1/uploads')
      .set(authHeader(residentToken))
      .attach('file', jpegBuffer, { filename: 'foto-falla.jpg', contentType: 'image/jpeg' })
      .expect(201);
    expect(uploaded.body.data).toMatchObject({
      originalName: 'foto-falla.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: jpegBuffer.length,
      storageDriver: 'LOCAL',
    });
    expect(typeof uploaded.body.data.id).toBe('number');
    expect(uploaded.body.data.createdAt).toBeTruthy();
    expect(uploaded.body.data.storagePath).toBeUndefined();
    const photoUpload = uploaded.body.data as { id: number };
    createdUploadIds.add(photoUpload.id);

    const filesAfterUpload = await readdir(tempUploadDir);
    expect(filesAfterUpload).toHaveLength(1);
    expect(filesAfterUpload[0]).toMatch(/\.jpg$/);

    // Subida de PDF por administración.
    const pdfUploaded = await http()
      .post('/api/v1/uploads')
      .set(authHeader(adminToken))
      .attach('file', pdfBuffer, { filename: 'informe.pdf', contentType: 'application/pdf' })
      .expect(201);
    expect(pdfUploaded.body.data).toMatchObject({
      originalName: 'informe.pdf',
      mimeType: 'application/pdf',
      sizeBytes: pdfBuffer.length,
    });
    const adminUpload = pdfUploaded.body.data as { id: number };
    createdUploadIds.add(adminUpload.id);

    // Validaciones de subida.
    await http().post('/api/v1/uploads').send({}).expect(401);
    await http()
      .post('/api/v1/uploads')
      .set(authHeader(securityToken))
      .attach('file', jpegBuffer, { filename: 'sin-permiso.jpg', contentType: 'image/jpeg' })
      .expect(403);
    await http().post('/api/v1/uploads').set(authHeader(residentToken)).send({}).expect(400);
    await http()
      .post('/api/v1/uploads')
      .set(authHeader(residentToken))
      .attach('file', Buffer.from('hola'), {
        filename: 'script.exe',
        contentType: 'application/x-msdownload',
      })
      .expect(400);
    await http()
      .post('/api/v1/uploads')
      .set(authHeader(residentToken))
      .attach('file', oversizedBuffer, { filename: 'grande.png', contentType: 'image/png' })
      .expect(400);
    await http()
      .post('/api/v1/uploads')
      .set(authHeader(residentToken))
      .attach('archivo', jpegBuffer, { filename: 'campo-malo.jpg', contentType: 'image/jpeg' })
      .expect(400);
    expect(await readdir(tempUploadDir)).toHaveLength(2);

    // Descarga con control de acceso.
    const downloaded = await http()
      .get(`/api/v1/uploads/${photoUpload.id}/download`)
      .set(authHeader(residentToken))
      .expect(200);
    expect(downloaded.headers['content-type']).toContain('image/jpeg');
    expect(downloaded.headers['content-length']).toBe(String(jpegBuffer.length));
    await http()
      .get(`/api/v1/uploads/${photoUpload.id}/download`)
      .set(authHeader(staffToken))
      .expect(200);
    await http()
      .get(`/api/v1/uploads/${photoUpload.id}/download`)
      .set(authHeader(adminToken))
      .expect(200);
    await http()
      .get(`/api/v1/uploads/${photoUpload.id}/download`)
      .set(authHeader(securityToken))
      .expect(403);
    await http()
      .get('/api/v1/uploads/abc/download')
      .set(authHeader(residentToken))
      .expect(400);
    await http()
      .get('/api/v1/uploads/999999999/download')
      .set(authHeader(residentToken))
      .expect(404);

    // Evidencia en reclamo.
    const complaint = await http()
      .post('/api/v1/complaints')
      .set(authHeader(residentToken))
      .send({
        category: 'mantenimiento',
        subject: `Fuga con foto ${suffix}`,
        description: 'Reclamo con evidencia fotográfica.',
      })
      .expect(201);
    const complaintId = Number(complaint.body.data.id);
    createdComplaintIds.add(complaintId);
    const complaintAttached = await http()
      .post(`/api/v1/complaints/${complaintId}/attachments`)
      .set(authHeader(residentToken))
      .send({ fileId: photoUpload.id })
      .expect(201);
    expect(complaintAttached.body.data.attachments).toEqual([
      expect.objectContaining({
        fileId: photoUpload.id,
        originalName: 'foto-falla.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: jpegBuffer.length,
      }),
    ]);
    await http()
      .post(`/api/v1/complaints/${complaintId}/attachments`)
      .set(authHeader(residentToken))
      .send({ fileId: photoUpload.id })
      .expect(409);
    await http()
      .post(`/api/v1/complaints/${complaintId}/attachments`)
      .set(authHeader(residentToken))
      .send({ fileId: adminUpload.id })
      .expect(403);

    // Evidencia en observación.
    const observation = await http()
      .post('/api/v1/observations')
      .set(authHeader(residentToken))
      .send({
        category: 'areas_comunes',
        description: `Luminaria apagada ${suffix}.`,
        location: 'Zona de parrillas',
      })
      .expect(201);
    const observationId = Number(observation.body.data.id);
    createdObservationIds.add(observationId);
    const observationAttached = await http()
      .post(`/api/v1/observations/${observationId}/attachments`)
      .set(authHeader(residentToken))
      .send({ fileId: photoUpload.id })
      .expect(201);
    expect(observationAttached.body.data.attachments).toEqual([
      expect.objectContaining({ fileId: photoUpload.id, originalName: 'foto-falla.jpg' }),
    ]);

    // Evidencia en recomendación (endpoint añadido en Fase 10).
    const suggestion = await http()
      .post('/api/v1/suggestions')
      .set(authHeader(residentToken))
      .send({
        category: 'areas_comunes',
        subject: `Bancas ${suffix}`,
        description: 'Sugiero instalar bancas con sombra.',
      })
      .expect(201);
    const suggestionId = Number(suggestion.body.data.id);
    createdSuggestionIds.add(suggestionId);
    expect(suggestion.body.data.attachments).toEqual([]);
    const suggestionAttached = await http()
      .post(`/api/v1/suggestions/${suggestionId}/attachments`)
      .set(authHeader(residentToken))
      .send({ fileId: photoUpload.id })
      .expect(201);
    expect(suggestionAttached.body.data.attachments).toEqual([
      expect.objectContaining({
        fileId: photoUpload.id,
        originalName: 'foto-falla.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: jpegBuffer.length,
      }),
    ]);
    await http()
      .post(`/api/v1/suggestions/${suggestionId}/attachments`)
      .set(authHeader(residentToken))
      .send({ fileId: photoUpload.id })
      .expect(409);
    await http()
      .post(`/api/v1/suggestions/${suggestionId}/attachments`)
      .set(authHeader(residentToken))
      .send({ fileId: adminUpload.id })
      .expect(403);
    await http()
      .post(`/api/v1/suggestions/${suggestionId}/attachments`)
      .set(authHeader(adminToken))
      .send({ fileId: adminUpload.id })
      .expect(201);
    const suggestionDetail = await http()
      .get(`/api/v1/suggestions/${suggestionId}`)
      .set(authHeader(residentToken))
      .expect(200);
    expect(suggestionDetail.body.data.attachments).toHaveLength(2);
    const suggestionList = await http()
      .get('/api/v1/suggestions')
      .query({ search: suffix })
      .set(authHeader(residentToken))
      .expect(200);
    expect(suggestionList.body.data.items[0].attachments).toHaveLength(2);
    expect(JSON.stringify(suggestionDetail.body)).not.toContain('passwordHash');

    // Evidencia en incidencia con una segunda subida del residente.
    const secondUpload = await http()
      .post('/api/v1/uploads')
      .set(authHeader(residentToken))
      .attach('file', pngBuffer, { filename: 'foto-incidencia.png', contentType: 'image/png' })
      .expect(201);
    expect(secondUpload.body.data).toMatchObject({
      originalName: 'foto-incidencia.png',
      mimeType: 'image/png',
      sizeBytes: pngBuffer.length,
    });
    const secondUploadId = Number(secondUpload.body.data.id);
    createdUploadIds.add(secondUploadId);

    const incident = await http()
      .post('/api/v1/incidents')
      .set(authHeader(residentToken))
      .send({
        type: 'agua',
        title: `Fuga con foto ${suffix}`,
        description: 'Incidencia con evidencia fotográfica.',
        occurredAt: PAST_DATE,
      })
      .expect(201);
    const incidentId = Number(incident.body.data.id);
    createdIncidentIds.add(incidentId);
    const incidentAttached = await http()
      .post(`/api/v1/incidents/${incidentId}/attachments`)
      .set(authHeader(residentToken))
      .send({ fileId: secondUploadId })
      .expect(201);
    expect(incidentAttached.body.data.attachments).toEqual([
      expect.objectContaining({
        fileId: secondUploadId,
        originalName: 'foto-incidencia.png',
        mimeType: 'image/png',
        sizeBytes: pngBuffer.length,
      }),
    ]);

    const audits = await dataSource.query<Array<{ action: string }>>(
      "SELECT action FROM audit_logs WHERE id > ? AND module IN ('uploads', 'suggestions')",
      [maxAuditId],
    );
    expect(audits.map((row) => row.action)).toEqual(
      expect.arrayContaining(['UPLOAD_CREATED', 'SUGGESTION_ATTACHMENT_ADDED']),
    );
  });
});
