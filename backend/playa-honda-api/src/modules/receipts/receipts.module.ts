import { Module } from '@nestjs/common';

import { OriginalDatabaseIntegrationModule } from '../../integrations/original-database/original-database.module.js';
import { PropertiesModule } from '../properties/properties.module.js';
import { ReceiptsController } from './receipts.controller.js';
import { ReceiptsService } from './receipts.service.js';

@Module({
  imports: [PropertiesModule, OriginalDatabaseIntegrationModule],
  controllers: [ReceiptsController],
  providers: [ReceiptsService],
})
export class ReceiptsModule {}
