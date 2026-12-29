import { CommonArea, ReservationStatus } from '../../database/app/entities/enums.js';

export interface ReservationDto {
  id: number;
  userId: number;
  propertyLinkId: number | null;
  propertyCode: string | null;
  areaCode: CommonArea;
  startAt: Date;
  endAt: Date;
  guestsCount: number;
  notes: string | null;
  status: ReservationStatus;
  cancelledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
