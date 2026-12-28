import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { APP_CONNECTION } from '../../database/connection-names.js';
import { PropertyLink } from '../../database/app/entities/property-link.entity.js';
import { Visitor } from '../../database/app/entities/visitor.entity.js';
import { AuditModule } from '../audit/audit.module.js';
import { VisitorsController } from './visitors.controller.js';
import { VisitorsService } from './visitors.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Visitor, PropertyLink], APP_CONNECTION), AuditModule],
  controllers: [VisitorsController],
  providers: [VisitorsService],
})
export class VisitorsModule {}
