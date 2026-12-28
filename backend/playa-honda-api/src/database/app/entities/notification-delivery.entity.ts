import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';

import { Device } from './device.entity.js';
import { NotificationDeliveryStatus } from './enums.js';
import { Notification } from './notification.entity.js';

/** Registro de cada intento de envío push de una notificación a un dispositivo. */
@Entity('notification_deliveries')
@Index('IDX_notification_deliveries_notification_id', ['notificationId'])
@Index('IDX_notification_deliveries_device_id', ['deviceId'])
@Index('IDX_notification_deliveries_status', ['status'])
export class NotificationDelivery {
  @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
  id!: number;

  @Column({ name: 'notification_id', type: 'int' })
  notificationId!: number;

  @Column({ name: 'device_id', type: 'int', nullable: true })
  deviceId!: number | null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: NotificationDeliveryStatus,
    default: NotificationDeliveryStatus.PENDING,
  })
  status!: NotificationDeliveryStatus;

  @Column({ name: 'error_message', type: 'varchar', length: 500, nullable: true })
  errorMessage!: string | null;

  @Column({ name: 'sent_at', type: 'datetime', nullable: true })
  sentAt!: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @ManyToOne(() => Notification, (notification) => notification.deliveries, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'notification_id' })
  notification!: Relation<Notification>;

  @ManyToOne(() => Device, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'device_id' })
  device!: Relation<Device> | null;
}
