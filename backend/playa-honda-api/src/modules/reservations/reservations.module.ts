import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { APP_CONNECTION } from '../../database/connection-names.js';
import { PropertyLink } from '../../database/app/entities/property-link.entity.js';
import { Reservation } from '../../database/app/entities/reservation.entity.js';
import { ReservationsController } from './reservations.controller.js';
import { ReservationsService } from './reservations.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Reservation, PropertyLink], APP_CONNECTION)],
  controllers: [ReservationsController],
  providers: [ReservationsService],
})
export class ReservationsModule {}
