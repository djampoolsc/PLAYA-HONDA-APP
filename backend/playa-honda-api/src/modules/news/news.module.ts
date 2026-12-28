import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { APP_CONNECTION } from '../../database/connection-names.js';
import { News } from '../../database/app/entities/news.entity.js';
import { AuditModule } from '../audit/audit.module.js';
import { NewsController } from './news.controller.js';
import { NewsService } from './news.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([News], APP_CONNECTION), AuditModule],
  controllers: [NewsController],
  providers: [NewsService],
})
export class NewsModule {}
