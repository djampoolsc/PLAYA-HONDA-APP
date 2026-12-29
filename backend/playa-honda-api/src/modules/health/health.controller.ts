import { Controller, Get, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { Public } from '../../common/decorators/public.decorator.js';
import { RequirePermissions } from '../../common/decorators/permissions.decorator.js';
import { ErrorResponseDto } from '../../common/dto/error-response.dto.js';
import { APP_CONNECTION } from '../../database/connection-names.js';
import { OriginalDatabaseService } from '../../integrations/original-database/original-database.service.js';

@ApiTags('Health')
@Public()
@Controller('health')
@SkipThrottle()
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(
    @InjectDataSource(APP_CONNECTION)
    private readonly appDataSource: DataSource,
    private readonly originalDatabase: OriginalDatabaseService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Estado del proceso (liveness). No consulta la base de datos.' })
  @ApiOkResponse({ description: 'La API está en ejecución.' })
  getHealth(): { status: string; timestamp: string } {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }

  @Get('ready')
  @ApiOperation({
    summary: 'Estado de la API y de las dos conexiones MySQL (readiness).',
    description: 'Comprueba appConnection (lectura/escritura) y originalConnection (solo lectura).',
  })
  @ApiOkResponse({ description: 'La API y las dos bases de datos responden.' })
  @ApiResponse({
    status: 503,
    description: 'Alguna base de datos no está disponible.',
    type: ErrorResponseDto,
  })
  async getReady(): Promise<{
    status: string;
    databases: { app: string; original: string };
  }> {
    const results = await Promise.allSettled([
      this.appDataSource.query('SELECT 1'),
      this.originalDatabase.ping(),
    ]);

    const [appResult, originalResult] = results;
    const failures: string[] = [];

    if (appResult.status === 'rejected') {
      failures.push('appConnection');
      this.logger.error('La conexión appConnection no responde', {
        error: appResult.reason instanceof Error ? appResult.reason.message : String(appResult.reason),
      });
    }
    if (originalResult.status === 'rejected') {
      failures.push('originalConnection');
      this.logger.error('La conexión originalConnection no responde', {
        error:
          originalResult.reason instanceof Error
            ? originalResult.reason.message
            : String(originalResult.reason),
      });
    }

    if (failures.length > 0) {
      throw new ServiceUnavailableException(
        'La API no está lista. Una o más bases de datos no responden.',
      );
    }

    return { status: 'ready', databases: { app: 'up', original: 'up' } };
  }

  @Get('metrics')
  @RequirePermissions('admin.manage')
  @ApiOperation({ summary: 'Métricas básicas protegidas del proceso y bases de datos.' })
  async getMetrics(): Promise<{
    uptimeSeconds: number;
    memory: NodeJS.MemoryUsage;
    databases: { app: string; original: string };
  }> {
    const results = await Promise.allSettled([
      this.appDataSource.query('SELECT 1'),
      this.originalDatabase.ping(),
    ]);
    return {
      uptimeSeconds: Math.round(process.uptime()),
      memory: process.memoryUsage(),
      databases: {
        app: results[0].status === 'fulfilled' ? 'up' : 'down',
        original: results[1].status === 'fulfilled' ? 'up' : 'down',
      },
    };
  }
}
