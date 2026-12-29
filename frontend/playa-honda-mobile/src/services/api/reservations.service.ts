import type { Reservation, ReservationInput } from '../../types/reservation';
import {
  httpRequest,
  type ApiEnvelope,
} from './client';

interface BackendReservation {
  id: number;
  areaCode: Reservation['areaCode'];
  startAt: string;
  endAt: string;
  guestsCount: number;
  notes: string | null;
  status: Reservation['status'];
  propertyCode: string | null;
  createdAt: string;
}

function mapReservation(item: BackendReservation): Reservation {
  return {
    id: item.id,
    areaCode: item.areaCode,
    startAt: item.startAt,
    endAt: item.endAt,
    guestsCount: item.guestsCount,
    notes: item.notes,
    status: item.status,
    propertyCode: item.propertyCode,
    createdAt: item.createdAt,
  };
}

export const reservationsService = {
  async list(): Promise<Reservation[]> {
    const response = await httpRequest<ApiEnvelope<BackendReservation[]>>('/reservations');
    return response.data.map(mapReservation);
  },

  async create(input: ReservationInput): Promise<Reservation> {
    const response = await httpRequest<ApiEnvelope<BackendReservation>>('/reservations', {
      method: 'POST',
      body: input,
    });
    return mapReservation(response.data);
  },

  async cancel(id: number): Promise<void> {
    await httpRequest<unknown>(`/reservations/${id}/cancel`, { method: 'POST' });
  },
};
