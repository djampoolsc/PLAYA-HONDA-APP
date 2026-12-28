import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { APP_CONNECTION } from '../../database/connection-names.js';
import { Upload } from '../../database/app/entities/upload.entity.js';
import { AuditModule } from '../audit/audit.module.js';
import { UploadsController } from './uploads.controller.js';
import { UploadsService } from './uploads.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Upload], APP_CONNECTION), AuditModule],
  controllers: [UploadsController],
  providers: [UploadsService],
})
export class UploadsModule {}
