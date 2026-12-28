import { Module } from '@nestjs/common';

import { OriginalDatabaseIntegrationModule } from '../../integrations/original-database/original-database.module.js';
import { HealthController } from './health.controller.js';

@Module({
  imports: [OriginalDatabaseIntegrationModule],
  controllers: [HealthController],
})
export class HealthModule {}
