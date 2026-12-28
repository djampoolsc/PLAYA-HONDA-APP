import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { APP_CONNECTION } from '../../database/connection-names.js';
import { Device } from '../../database/app/entities/device.entity.js';
import { NotificationDelivery } from '../../database/app/entities/notification-delivery.entity.js';
import { Notification } from '../../database/app/entities/notification.entity.js';
import { User } from '../../database/app/entities/user.entity.js';
import { FirebaseModule } from '../../integrations/firebase/firebase.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsService } from './notifications.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [Notification, NotificationDelivery, Device, User],
      APP_CONNECTION,
    ),
    FirebaseModule,
    AuditModule,
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
