export type CommonArea = 'PISCINA' | 'PARRILLAS' | 'TENIS' | 'FRONTON' | 'SALON';
export type ReservationStatus = 'PENDING' | 'AUTHORIZED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';

export interface Reservation {
  id: number;
  areaCode: CommonArea;
  startAt: string;
  endAt: string;
  guestsCount: number;
  notes: string | null;
  status: ReservationStatus;
  propertyCode: string | null;
  createdAt: string;
}

export interface ReservationInput {
  areaCode: CommonArea;
  startAt: string;
  endAt: string;
  guestsCount: number;
  notes?: string;
  propertyCode?: string;
}
