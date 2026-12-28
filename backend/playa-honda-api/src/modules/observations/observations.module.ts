import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { APP_CONNECTION } from '../../database/connection-names.js';
import { ObservationUpdate } from '../../database/app/entities/observation-update.entity.js';
import { Observation } from '../../database/app/entities/observation.entity.js';
import { AuditModule } from '../audit/audit.module.js';
import { CasesModule } from '../cases/cases.module.js';
import { ObservationsController } from './observations.controller.js';
import { ObservationsService } from './observations.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Observation, ObservationUpdate], APP_CONNECTION),
    CasesModule,
    AuditModule,
  ],
  controllers: [ObservationsController],
  providers: [ObservationsService],
})
export class ObservationsModule {}
