import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { APP_CONNECTION } from '../../database/connection-names.js';
import { ServiceReading } from '../../database/app/entities/service-reading.entity.js';
import { OriginalDatabaseIntegrationModule } from '../../integrations/original-database/original-database.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { PropertiesModule } from '../properties/properties.module.js';
import { ServicesController } from './services.controller.js';
import { ServicesService } from './services.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([ServiceReading], APP_CONNECTION),
    PropertiesModule,
    AuditModule,
    OriginalDatabaseIntegrationModule,
  ],
  controllers: [ServicesController],
  providers: [ServicesService],
})
export class ServicesModule {}
