import type { AppNotification, NotificationType } from '../../types/notification';
import { API_CONFIG, httpRequest, mockDelay, type ApiEnvelope, type PaginatedData } from './client';
import { MOCK_NOTIFICATIONS } from '../../data/mock/notifications';

interface BackendNotification {
  id: number;
  title: string;
  body: string;
  type: string;
  data: Record<string, unknown> | null;
  isRead: boolean;
  createdAt: string;
}

function mapType(type: string): NotificationType {
  const normalized = type.toLowerCase();
  if (normalized.includes('receipt') || normalized.includes('recibo')) return 'recibo';
  if (normalized.includes('incident') || normalized.includes('incidencia')) return 'incidencia';
  if (normalized.includes('news') || normalized.includes('noticia')) return 'noticia';
  if (normalized.includes('visitor') || normalized.includes('invitado')) return 'invitados';
  return 'general';
}

function mapNotification(item: BackendNotification): AppNotification {
  const link = typeof item.data?.link === 'string' ? item.data.link : undefined;
  return {
    id: String(item.id),
    title: item.title,
    message: item.body,
    date: new Date(item.createdAt).toISOString(),
    type: mapType(item.type),
    read: item.isRead,
    ...(link ? { link } : {}),
  };
}

export const notificationsService = {
  async getNotifications(): Promise<AppNotification[]> {
    if (API_CONFIG.mode === 'http') {
      const response = await httpRequest<ApiEnvelope<PaginatedData<BackendNotification>>>(
        '/notifications?limit=100',
      );
      return response.data.items.map(mapNotification);
    }
    await mockDelay(450);
    return MOCK_NOTIFICATIONS.map((item) => ({ ...item }));
  },

  async markRead(id: string): Promise<void> {
    if (API_CONFIG.mode === 'http') {
      await httpRequest<unknown>(`/notifications/${encodeURIComponent(id)}/read`, {
        method: 'PATCH',
      });
    }
  },

  async registerDevice(fcmToken: string, appVersion: string): Promise<void> {
    if (API_CONFIG.mode !== 'http') {
      return;
    }
    await httpRequest<unknown>('/notifications/devices', {
      method: 'POST',
      body: {
        platform: 'ANDROID',
        fcmToken,
        deviceName: 'Android',
        appVersion,
      },
    });
  },
};
