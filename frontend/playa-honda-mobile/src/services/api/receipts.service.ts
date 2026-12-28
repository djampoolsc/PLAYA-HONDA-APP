import { MOCK_RECEIPTS } from '../../data/mock/receipts';
import type { Receipt } from '../../types/receipt';

import { API_CONFIG, ApiError, httpRequest, mockDelay } from './client';
import type { ApiEnvelope, PaginatedData } from './client';

/**
 * Servicio de recibos.
 * En modo 'mock' devuelve los datos de demostración.
 * En modo 'http' llama a NestJS: GET /receipts y GET /receipts/:id.
 */
export const receiptsService = {
  async getReceipts(): Promise<Receipt[]> {
    if (API_CONFIG.mode === 'http') {
      const response = await httpRequest<ApiEnvelope<PaginatedData<Receipt>>>('/receipts?limit=100');
      return response.data.items;
    }
    await mockDelay(450);
    return MOCK_RECEIPTS.map((receipt) => ({ ...receipt }));
  },

  async getReceiptById(id: string): Promise<Receipt | null> {
    if (API_CONFIG.mode === 'http') {
      try {
        const response = await httpRequest<ApiEnvelope<Receipt>>(`/receipts/${encodeURIComponent(id)}`);
        return response.data;
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          return null;
        }
        throw error;
      }
    }
    await mockDelay(350);
    const receipt = MOCK_RECEIPTS.find((item) => item.id === id);
    return receipt ? { ...receipt } : null;
  },
};
