import type { Payment } from '../../types/payment';
import { httpRequest, type ApiEnvelope } from './client';

export interface CreatePaymentInput {
  receiptReference: string;
  amount: number;
  paidAt: string;
  proofUploadId: number;
  notes?: string;
}

export const paymentsService = {
  async list(): Promise<Payment[]> {
    const response = await httpRequest<ApiEnvelope<Payment[]>>('/payments');
    return response.data;
  },

  async create(input: CreatePaymentInput): Promise<Payment> {
    const response = await httpRequest<ApiEnvelope<Payment>>('/payments', {
      method: 'POST',
      body: input,
    });
    return response.data;
  },
};
