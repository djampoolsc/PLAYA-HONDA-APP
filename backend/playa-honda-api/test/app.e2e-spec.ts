import { Controller, Get, type INestApplication } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModule } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';

import { AllExceptionsFilter } from './../src/common/filters/all-exceptions.filter.js';
import { TransformInterceptor } from './../src/common/interceptors/transform.interceptor.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/bootstrap.js';

describe('API base (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/health responde con el sobre estándar y cabeceras de seguridad', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/health').expect(200);

    expect(response.body).toMatchObject({
      success: true,
      message: 'Operación realizada correctamente',
      data: { status: 'ok' },
    });
    expect(response.headers['x-request-id']).toBeTruthy();
    expect(response.headers['x-content-type-options']).toBe('nosniff');
  });

  it('GET /api/v1/health/ready comprueba appConnection y originalConnection', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/health/ready').expect(200);

    expect(response.body).toMatchObject({
      success: true,
      data: { status: 'ready', databases: { app: 'up', original: 'up' } },
    });
  });

  it('devuelve 404 con el formato de error estándar', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/no-existe').expect(404);

    expect(response.body).toMatchObject({ success: false, statusCode: 404 });
    expect(typeof response.body.message).toBe('string');
  });

  const swaggerEnabled =
    process.env.NODE_ENV !== 'production' && process.env.SWAGGER_ENABLED !== 'false';

  (swaggerEnabled ? it : it.skip)(
    'expone Swagger en /api/docs y el documento en /api/docs-json',
    async () => {
      await request(app.getHttpServer()).get('/api/docs').expect(200);

      const document = await request(app.getHttpServer()).get('/api/docs-json').expect(200);
      expect(document.body.openapi).toMatch(/^3\./);
      expect(document.body.paths).toHaveProperty('/api/v1/health');
    },
  );
});

@Controller('throttle-check')
class ThrottleCheckController {
  @Get()
  check(): { ok: boolean } {
    return { ok: true };
  }
}

describe('Límite de peticiones (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 2 }])],
      controllers: [ThrottleCheckController],
      providers: [
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: APP_FILTER, useClass: AllExceptionsFilter },
        { provide: APP_INTERCEPTOR, useClass: TransformInterceptor },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('responde 429 con el formato de error estándar al superar el límite', async () => {
    await request(app.getHttpServer()).get('/throttle-check').expect(200);
    await request(app.getHttpServer()).get('/throttle-check').expect(200);

    const response = await request(app.getHttpServer()).get('/throttle-check').expect(429);

    expect(response.body).toMatchObject({ success: false, statusCode: 429 });
    expect(typeof response.body.message).toBe('string');
    expect(response.headers['retry-after']).toBeDefined();
  });
});
