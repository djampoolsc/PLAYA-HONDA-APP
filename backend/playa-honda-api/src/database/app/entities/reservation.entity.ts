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

import { CommonArea, ReservationStatus } from './enums.js';
import { PropertyLink } from './property-link.entity.js';
import { User } from './user.entity.js';

@Entity('reservations')
@Index('IDX_reservations_area_period', ['areaCode', 'startAt', 'endAt'])
@Index('IDX_reservations_user_status', ['userId', 'status'])
export class Reservation {
  @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
  id!: number;

  @Column({ name: 'user_id', type: 'int' })
  userId!: number;

  @Column({ name: 'property_link_id', type: 'int', nullable: true })
  propertyLinkId!: number | null;

  @Column({ name: 'area_code', type: 'enum', enum: CommonArea })
  areaCode!: CommonArea;

  @Column({ name: 'start_at', type: 'datetime' })
  startAt!: Date;

  @Column({ name: 'end_at', type: 'datetime' })
  endAt!: Date;

  @Column({ name: 'guests_count', type: 'int', default: 1 })
  guestsCount!: number;

  @Column({ name: 'notes', type: 'text', nullable: true })
  notes!: string | null;

  @Column({ name: 'status', type: 'enum', enum: ReservationStatus, default: ReservationStatus.PENDING })
  status!: ReservationStatus;

  @Column({ name: 'cancelled_at', type: 'datetime', nullable: true })
  cancelledAt!: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user!: Relation<User>;

  @ManyToOne(() => PropertyLink, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'property_link_id' })
  propertyLink!: Relation<PropertyLink> | null;
}
