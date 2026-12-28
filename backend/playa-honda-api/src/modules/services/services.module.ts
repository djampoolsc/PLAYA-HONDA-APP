import { Module } from '@nestjs/common';

import { OriginalDatabaseIntegrationModule } from '../../integrations/original-database/original-database.module.js';
import { PropertiesModule } from '../properties/properties.module.js';
import { ServicesController } from './services.controller.js';
import { ServicesService } from './services.service.js';

@Module({
  imports: [PropertiesModule, OriginalDatabaseIntegrationModule],
  controllers: [ServicesController],
  providers: [ServicesService],
})
export class ServicesModule {}
