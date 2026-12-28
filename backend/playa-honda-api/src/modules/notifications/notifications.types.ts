import type { DevicePlatform } from '../../database/app/entities/enums.js';
import type { PaginationMeta } from '../../common/utils/pagination.js';

export interface DeviceDto {
  id: number;
  platform: DevicePlatform;
  deviceName: string | null;
  appVersion: string | null;
  hasPushToken: boolean;
  lastSeenAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotificationDto {
  id: number;
  userId: number;
  title: string;
  body: string;
  type: string;
  data: Record<string, unknown> | null;
  isRead: boolean;
  readAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotificationListResult {
  items: NotificationDto[];
  meta: PaginationMeta;
  unreadCount: number;
}

export interface NotificationDeliverySummary {
  total: number;
  sent: number;
  failed: number;
  skipped: number;
}

export interface SendNotificationResult {
  notification: NotificationDto;
  deliveries: NotificationDeliverySummary;
}
