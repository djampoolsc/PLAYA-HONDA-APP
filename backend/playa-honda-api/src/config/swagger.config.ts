import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/**
 * Swagger / OpenAPI en /api/docs (JSON en /api/docs-json).
 * Se registra solo cuando SWAGGER_ENABLED está activo (por defecto fuera de producción).
 */
export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('Playa Honda API')
    .setDescription(
      'API REST central de la aplicación móvil Playa Honda. ' +
        'Consulta la base original de la intranet en modo solo lectura y guarda los datos nuevos en la base de la aplicación.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('Health', 'Estado del servicio y de las conexiones MySQL')
    .build();

  const documentFactory = () => {
    const document = SwaggerModule.createDocument(app, config);

    // SwaggerModule.setup() sirve estas rutas fuera del router de Nest.
    document.paths['/api/docs-json'] = {
      get: {
        tags: ['Docs'],
        summary: 'Este documento OpenAPI en JSON',
        responses: { '200': { description: 'Documento OpenAPI' } },
      },
    };
    document.paths['/api/docs-yaml'] = {
      get: {
        tags: ['Docs'],
        summary: 'Este documento OpenAPI en YAML',
        responses: { '200': { description: 'Documento OpenAPI' } },
      },
    };

    return document;
  };

  SwaggerModule.setup('api/docs', app, documentFactory, {
    swaggerOptions: { persistAuthorization: true },
  });
}
