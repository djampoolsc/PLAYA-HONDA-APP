import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';

import { API_PREFIX, getAppConfig } from './config/app.config.js';
import { setupSwagger } from './config/swagger.config.js';

/**
 * Configura la aplicación HTTP: seguridad, CORS, prefijo global, Swagger y apagado ordenado.
 * Se usa en main.ts y en las pruebas e2e.
 */
export function configureApp(app: NestExpressApplication): void {
  const configService = app.get(ConfigService);
  const appConfig = getAppConfig(configService);

  app.set('trust proxy', appConfig.trustProxyHops);

  // Helmet añade cabeceras de seguridad. En desarrollo se desactiva CSP para no bloquear Swagger UI.
  app.use(helmet({ contentSecurityPolicy: appConfig.env === 'production' ? undefined : false }));

  const allowAllOrigins = appConfig.corsOrigins.includes('*');
  const allowedOrigins = new Set(appConfig.corsOrigins);

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (error: Error | null, allow?: boolean) => void,
    ): void => {
      // Sin cabecera Origin: peticiones de servidor, curl o apps nativas.
      if (!origin || allowAllOrigins || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Accept', 'Authorization', 'Content-Type', 'X-Request-Id'],
    exposedHeaders: ['X-Request-Id'],
    credentials: false,
    maxAge: 86_400,
  });

  app.setGlobalPrefix(API_PREFIX);
  app.enableShutdownHooks();

  const server = app.getHttpServer() as { keepAliveTimeout: number; headersTimeout: number };
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;

  if (appConfig.swaggerEnabled) {
    setupSwagger(app);
  }
}
