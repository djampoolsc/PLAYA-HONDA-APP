import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { APP_CONNECTION } from '../../database/connection-names.js';
import { ComplaintUpdate } from '../../database/app/entities/complaint-update.entity.js';
import { Complaint } from '../../database/app/entities/complaint.entity.js';
import { User } from '../../database/app/entities/user.entity.js';
import { AuditModule } from '../audit/audit.module.js';
import { CasesModule } from '../cases/cases.module.js';
import { ComplaintsController } from './complaints.controller.js';
import { ComplaintsService } from './complaints.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Complaint, ComplaintUpdate, User], APP_CONNECTION),
    CasesModule,
    AuditModule,
  ],
  controllers: [ComplaintsController],
  providers: [ComplaintsService],
})
export class ComplaintsModule {}
