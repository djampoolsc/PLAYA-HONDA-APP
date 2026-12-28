import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AUDIT_ACTIONS } from '../../common/constants/audit-actions.constants.js';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
import {
  buildPaginationMeta,
  getPaginationParams,
} from '../../common/utils/pagination.js';
import type { RequestContext } from '../../common/utils/request-context.js';
import { APP_CONNECTION } from '../../database/connection-names.js';
import { Device } from '../../database/app/entities/device.entity.js';
import { NotificationDeliveryStatus } from '../../database/app/entities/enums.js';
import { NotificationDelivery } from '../../database/app/entities/notification-delivery.entity.js';
import { Notification } from '../../database/app/entities/notification.entity.js';
import { User } from '../../database/app/entities/user.entity.js';
import { AuditService } from '../audit/audit.service.js';
import { FirebaseService } from '../../integrations/firebase/firebase.service.js';
import type { CreateNotificationDto } from './dto/create-notification.dto.js';
import type {
  NotificationSortField,
  NotificationsQueryDto,
} from './dto/notifications-query.dto.js';
import type { RegisterDeviceDto } from './dto/register-device.dto.js';
import { toDeviceDto, toNotificationDto } from './notifications.mapper.js';
import type {
  DeviceDto,
  NotificationDeliverySummary,
  NotificationDto,
  NotificationListResult,
  SendNotificationResult,
} from './notifications.types.js';

const NOTIFICATION_SORT_COLUMNS: Record<NotificationSortField, string> = {
  createdAt: 'notification.createdAt',
  readAt: 'notification.readAt',
  title: 'notification.title',
};

const MAX_DATA_LENGTH = 4000;

function escapeLikePattern(value: string): string {
  return value.replace(/[!%_]/g, '!$&');
}

function normalizeOptionalText(value: string | undefined): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : null;
}

function toPushData(data: Record<string, unknown> | null): Record<string, string> | undefined {
  if (!data) {
    return undefined;
  }
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value === null || value === undefined) {
      continue;
    }
    result[key] = typeof value === 'string' ? value : JSON.stringify(value);
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification, APP_CONNECTION)
    private readonly notificationsRepository: Repository<Notification>,
    @InjectRepository(Device, APP_CONNECTION)
    private readonly devicesRepository: Repository<Device>,
    @InjectRepository(NotificationDelivery, APP_CONNECTION)
    private readonly deliveriesRepository: Repository<NotificationDelivery>,
    @InjectRepository(User, APP_CONNECTION)
    private readonly usersRepository: Repository<User>,
    private readonly firebaseService: FirebaseService,
    private readonly auditService: AuditService,
  ) {}

  /** Registra o actualiza el dispositivo del usuario autenticado. */
  async registerDevice(
    actor: AuthenticatedUser,
    dto: RegisterDeviceDto,
    context?: RequestContext,
  ): Promise<DeviceDto> {
    const fcmToken = normalizeOptionalText(dto.fcmToken);
    const deviceName = normalizeOptionalText(dto.deviceName);
    const appVersion = normalizeOptionalText(dto.appVersion);
    const now = new Date();

    let device: Device | null = null;
    let reassignedFromUserId: number | null = null;

    if (fcmToken) {
      // El token identifica al dispositivo. Si cambió de cuenta, se reasigna al usuario actual.
      device = await this.devicesRepository.findOne({ where: { fcmToken } });
      if (device && device.userId !== actor.id) {
        reassignedFromUserId = device.userId;
      }
    } else {
      const qb = this.devicesRepository
        .createQueryBuilder('device')
        .where('device.userId = :userId', { userId: actor.id })
        .andWhere('device.platform = :platform', { platform: dto.platform })
        .andWhere('device.fcmToken IS NULL');
      if (deviceName) {
        qb.andWhere('device.deviceName = :deviceName', { deviceName });
      } else {
        qb.andWhere('device.deviceName IS NULL');
      }
      device = await qb.orderBy('device.id', 'DESC').getOne();
    }

    if (device) {
      if (device.userId !== actor.id) {
        device.userId = actor.id;
        device.fcmToken = fcmToken;
      }
      device.platform = dto.platform;
      device.deviceName = deviceName;
      device.appVersion = appVersion;
      device.lastSeenAt = now;
    } else {
      device = this.devicesRepository.create({
        userId: actor.id,
        platform: dto.platform,
        fcmToken,
        deviceName,
        appVersion,
        lastSeenAt: now,
      });
    }

    const saved = await this.devicesRepository.save(device);

    await this.auditService.record({
      userId: actor.id,
      action: AUDIT_ACTIONS.DEVICE_REGISTERED,
      module: 'notifications',
      entityType: 'Device',
      entityId: saved.id,
      description: 'Dispositivo registrado o actualizado.',
      metadata: {
        platform: saved.platform,
        hasPushToken: Boolean(saved.fcmToken),
        reassignedFromUserId,
      },
      context,
    });

    return toDeviceDto(saved);
  }

  async list(actor: AuthenticatedUser, query: NotificationsQueryDto): Promise<NotificationListResult> {
    const { page, limit, skip, take } = getPaginationParams(query);

    const qb = this.notificationsRepository
      .createQueryBuilder('notification')
      .where('notification.userId = :userId', { userId: actor.id });

    if (query.isRead !== undefined) {
      qb.andWhere('notification.isRead = :isRead', { isRead: query.isRead });
    }
    const type = query.type?.trim().toUpperCase();
    if (type) {
      qb.andWhere('notification.type = :type', { type });
    }
    const search = query.search?.trim();
    if (search) {
      const term = `%${escapeLikePattern(search)}%`;
      qb.andWhere(
        "(notification.title LIKE :term ESCAPE '!' OR notification.body LIKE :term ESCAPE '!')",
        { term },
      );
    }

    const sortColumn =
      NOTIFICATION_SORT_COLUMNS[query.sortBy ?? 'createdAt'] ?? 'notification.createdAt';
    qb.orderBy(sortColumn, query.order === 'asc' ? 'ASC' : 'DESC')
      .addOrderBy('notification.id', 'DESC')
      .skip(skip)
      .take(take);

    const [notifications, total] = await qb.getManyAndCount();
    const unreadCount = await this.notificationsRepository.count({
      where: { userId: actor.id, isRead: false },
    });

    return {
      items: notifications.map(toNotificationDto),
      meta: buildPaginationMeta(total, page, limit),
      unreadCount,
    };
  }

  /** Marca una notificación propia como leída. Es idempotente. */
  async markRead(
    actor: AuthenticatedUser,
    id: number,
    context?: RequestContext,
  ): Promise<NotificationDto> {
    const notification = await this.notificationsRepository.findOne({
      where: { id, userId: actor.id },
    });
    if (!notification) {
      throw new NotFoundException('Notificación no encontrada.');
    }

    if (!notification.isRead) {
      notification.isRead = true;
      // La columna es datetime: se guarda con precisión de segundos.
      const readAt = new Date();
      readAt.setMilliseconds(0);
      notification.readAt = readAt;
      await this.notificationsRepository.save(notification);
      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.NOTIFICATION_READ,
        module: 'notifications',
        entityType: 'Notification',
        entityId: notification.id,
        description: 'Notificación marcada como leída.',
        context,
      });
    }

    return toNotificationDto(notification);
  }

  /** Crea una notificación para un usuario y prepara el envío push a sus dispositivos. */
  async send(
    actor: AuthenticatedUser,
    dto: CreateNotificationDto,
    context?: RequestContext,
  ): Promise<SendNotificationResult> {
    const user = await this.usersRepository.findOne({ where: { id: dto.userId } });
    if (!user) {
      throw new NotFoundException('Usuario no encontrado.');
    }

    const title = dto.title.trim();
    const body = dto.body.trim();
    if (title.length === 0 || body.length === 0) {
      throw new BadRequestException('El título y el cuerpo son obligatorios.');
    }
    const type = (normalizeOptionalText(dto.type) ?? 'GENERAL').toUpperCase();
    const data = dto.data ?? null;
    if (data && JSON.stringify(data).length > MAX_DATA_LENGTH) {
      throw new BadRequestException('El campo data es demasiado grande.');
    }

    const notification = await this.notificationsRepository.save(
      this.notificationsRepository.create({
        userId: user.id,
        title,
        body,
        type,
        data,
        isRead: false,
        readAt: null,
      }),
    );

    const summary = await this.dispatchPush(notification);

    await this.auditService.record({
      userId: actor.id,
      action: AUDIT_ACTIONS.NOTIFICATION_SENT,
      module: 'notifications',
      entityType: 'Notification',
      entityId: notification.id,
      description: 'Notificación creada para un usuario.',
      metadata: {
        targetUserId: user.id,
        type,
        deliveries: { ...summary },
      },
      context,
    });

    return { notification: toNotificationDto(notification), deliveries: summary };
  }

  private async dispatchPush(notification: Notification): Promise<NotificationDeliverySummary> {
    const devices = await this.devicesRepository
      .createQueryBuilder('device')
      .where('device.userId = :userId', { userId: notification.userId })
      .andWhere('device.fcmToken IS NOT NULL')
      .orderBy('device.id', 'ASC')
      .getMany();

    const tokens = devices
      .map((device) => device.fcmToken)
      .filter((token): token is string => Boolean(token));

    const summary: NotificationDeliverySummary = {
      total: devices.length,
      sent: 0,
      failed: 0,
      skipped: 0,
    };
    if (devices.length === 0) {
      return summary;
    }

    // sendToTokens no lanza errores: devuelve SKIPPED o FAILED cuando no puede enviar.
    const results = await this.firebaseService.sendToTokens(tokens, {
      title: notification.title,
      body: notification.body,
      data: toPushData(notification.data),
    });

    const sentAt = new Date();
    const deliveries = devices.map((device) => {
      const result = device.fcmToken ? results.get(device.fcmToken) : undefined;
      const status = result?.status ?? 'SKIPPED';
      if (status === 'SENT') {
        summary.sent += 1;
      } else if (status === 'FAILED') {
        summary.failed += 1;
      } else {
        summary.skipped += 1;
      }
      return this.deliveriesRepository.create({
        notificationId: notification.id,
        deviceId: device.id,
        status: NotificationDeliveryStatus[status],
        errorMessage: result?.errorMessage ?? (status === 'SKIPPED' ? 'Push no configurado.' : null),
        sentAt: status === 'SENT' ? sentAt : null,
      });
    });

    await this.deliveriesRepository.save(deliveries);
    return summary;
  }
}
