import { MOCK_PROPERTY } from '../../data/mock/property';
import type { PropertyInfo } from '../../types/property';

import { API_CONFIG, ApiError, httpRequest, mockDelay } from './client';
import type { ApiEnvelope, PaginatedData } from './client';

/**
 * Servicio de propiedad.
 * En modo 'mock' devuelve los datos de demostración.
 * En modo 'http' llama a NestJS: GET /properties (propiedades del usuario).
 */
export const propertyService = {
  async getProperty(): Promise<PropertyInfo> {
    if (API_CONFIG.mode === 'http') {
      const response = await httpRequest<ApiEnvelope<PaginatedData<PropertyInfo>>>('/properties?limit=1');
      const property = response.data.items[0];
      if (!property) {
        throw new ApiError('No tienes una propiedad vinculada a tu cuenta.', 404);
      }
      return property;
    }
    await mockDelay(400);
    return { ...MOCK_PROPERTY };
  },
};
