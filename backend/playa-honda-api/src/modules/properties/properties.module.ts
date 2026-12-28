import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { APP_CONNECTION } from '../../database/connection-names.js';
import { PropertyLink } from '../../database/app/entities/property-link.entity.js';
import { User } from '../../database/app/entities/user.entity.js';
import { OriginalDatabaseIntegrationModule } from '../../integrations/original-database/original-database.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { PropertiesController } from './properties.controller.js';
import { PropertiesService } from './properties.service.js';
import { PropertyAccessService } from './property-access.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([PropertyLink, User], APP_CONNECTION),
    OriginalDatabaseIntegrationModule,
    AuditModule,
  ],
  controllers: [PropertiesController],
  providers: [PropertiesService, PropertyAccessService],
  exports: [PropertyAccessService],
})
export class PropertiesModule {}
