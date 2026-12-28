import type { Device } from '../../database/app/entities/device.entity.js';
import type { Notification } from '../../database/app/entities/notification.entity.js';
import type { DeviceDto, NotificationDto } from './notifications.types.js';

/** No expone el token FCM del dispositivo. */
export function toDeviceDto(device: Device): DeviceDto {
  return {
    id: device.id,
    platform: device.platform,
    deviceName: device.deviceName,
    appVersion: device.appVersion,
    hasPushToken: Boolean(device.fcmToken),
    lastSeenAt: device.lastSeenAt,
    createdAt: device.createdAt,
    updatedAt: device.updatedAt,
  };
}

export function toNotificationDto(notification: Notification): NotificationDto {
  return {
    id: notification.id,
    userId: notification.userId,
    title: notification.title,
    body: notification.body,
    type: notification.type,
    data: notification.data,
    isRead: notification.isRead,
    readAt: notification.readAt,
    createdAt: notification.createdAt,
    updatedAt: notification.updatedAt,
  };
}
