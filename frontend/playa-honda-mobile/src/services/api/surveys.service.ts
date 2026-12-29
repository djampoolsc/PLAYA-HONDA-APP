import type { Survey } from '../../types/survey';
import { httpRequest, type ApiEnvelope } from './client';

export const surveysService = {
  async list(): Promise<Survey[]> {
    const response = await httpRequest<ApiEnvelope<Survey[]>>('/surveys');
    return response.data;
  },

  async respond(id: number, answers: Record<string, string | string[]>): Promise<void> {
    await httpRequest<unknown>(`/surveys/${id}/respond`, {
      method: 'POST',
      body: { answers },
    });
  },
};
