import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { APP_CONNECTION } from '../../database/connection-names.js';
import { IncidentUpdate } from '../../database/app/entities/incident-update.entity.js';
import { Incident } from '../../database/app/entities/incident.entity.js';
import { User } from '../../database/app/entities/user.entity.js';
import { AuditModule } from '../audit/audit.module.js';
import { CasesModule } from '../cases/cases.module.js';
import { IncidentsController } from './incidents.controller.js';
import { IncidentsService } from './incidents.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Incident, IncidentUpdate, User], APP_CONNECTION),
    CasesModule,
    AuditModule,
  ],
  controllers: [IncidentsController],
  providers: [IncidentsService],
})
export class IncidentsModule {}
