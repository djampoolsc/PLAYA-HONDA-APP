import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { APP_CONNECTION } from '../../database/connection-names.js';
import { PropertyLink } from '../../database/app/entities/property-link.entity.js';
import { UploadAttachment } from '../../database/app/entities/upload-attachment.entity.js';
import { Upload } from '../../database/app/entities/upload.entity.js';
import { CaseAttachmentsService } from './case-attachments.service.js';
import { CasePropertyResolver } from './case-property.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([PropertyLink, Upload, UploadAttachment], APP_CONNECTION)],
  providers: [CasePropertyResolver, CaseAttachmentsService],
  exports: [CasePropertyResolver, CaseAttachmentsService],
})
export class CasesModule {}
