import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { APP_CONNECTION } from '../../database/connection-names.js';
import { Payment } from '../../database/app/entities/payment.entity.js';
import { Upload } from '../../database/app/entities/upload.entity.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Payment, Upload], APP_CONNECTION)],
  controllers: [PaymentsController],
  providers: [PaymentsService],
})
export class PaymentsModule {}
