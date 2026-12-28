import { ConsoleLogger, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';

import { AppModule } from './app.module.js';
import { configureApp } from './bootstrap.js';
import { API_PREFIX, getAppConfig } from './config/app.config.js';

async function bootstrap(): Promise<void> {
  const env = process.env.NODE_ENV ?? 'development';

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: new ConsoleLogger({
      json: env === 'production',
      logLevels: ['log', 'warn', 'error', 'fatal'],
      redact: ['password', 'authorization', 'token', 'accessToken', 'refreshToken', 'clave'],
    }),
  });

  configureApp(app);

  const appConfig = getAppConfig(app.get(ConfigService));
  await app.listen(appConfig.port, appConfig.host);

  const logger = new Logger('Bootstrap');
  logger.log(
    `API Playa Honda escuchando en http://${appConfig.host}:${appConfig.port}/${API_PREFIX}` +
      (appConfig.swaggerEnabled ? ` · Swagger en /api/docs` : ''),
  );
}

await bootstrap();
