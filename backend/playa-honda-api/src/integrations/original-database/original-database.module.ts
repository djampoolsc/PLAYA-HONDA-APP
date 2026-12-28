import { Module } from '@nestjs/common';

import { OriginalDatabaseModule } from '../../database/original/original-database.module.js';
import { OriginalDatabaseService } from './original-database.service.js';
import { OriginalNewsQueryService } from './original-news-query.service.js';
import { OriginalPropertiesQueryService } from './original-properties-query.service.js';
import { OriginalReceiptsQueryService } from './original-receipts-query.service.js';
import { OriginalServicesQueryService } from './original-services-query.service.js';

@Module({
  imports: [OriginalDatabaseModule],
  providers: [
    OriginalDatabaseService,
    OriginalPropertiesQueryService,
    OriginalReceiptsQueryService,
    OriginalServicesQueryService,
    OriginalNewsQueryService,
  ],
  exports: [
    OriginalDatabaseService,
    OriginalPropertiesQueryService,
    OriginalReceiptsQueryService,
    OriginalServicesQueryService,
    OriginalNewsQueryService,
  ],
})
export class OriginalDatabaseIntegrationModule {}
