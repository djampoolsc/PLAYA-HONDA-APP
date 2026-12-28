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

import { VisitorStatus } from './enums.js';
import { PropertyLink } from './property-link.entity.js';
import { User } from './user.entity.js';

@Entity('visitors')
@Index('UQ_visitors_authorization_code', ['authorizationCode'], { unique: true })
@Index('IDX_visitors_registered_by_status', ['registeredByUserId', 'status'])
@Index('IDX_visitors_property_link_date', ['propertyLinkId', 'visitDate'])
@Index('IDX_visitors_validated_by', ['validatedByUserId'])
export class Visitor {
  @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
  id!: number;

  @Column({ name: 'property_link_id', type: 'int', nullable: true })
  propertyLinkId!: number | null;

  @Column({ name: 'registered_by_user_id', type: 'int' })
  registeredByUserId!: number;

  @Column({ name: 'validated_by_user_id', type: 'int', nullable: true })
  validatedByUserId!: number | null;

  @Column({ name: 'full_name', type: 'varchar', length: 150 })
  fullName!: string;

  @Column({ name: 'document_type', type: 'varchar', length: 20, nullable: true })
  documentType!: string | null;

  @Column({ name: 'document_number', type: 'varchar', length: 30, nullable: true })
  documentNumber!: string | null;

  @Column({ name: 'visit_date', type: 'date' })
  visitDate!: string;

  @Column({ name: 'estimated_entry_at', type: 'datetime', nullable: true })
  estimatedEntryAt!: Date | null;

  @Column({ name: 'estimated_exit_at', type: 'datetime', nullable: true })
  estimatedExitAt!: Date | null;

  @Column({ name: 'guests_count', type: 'int', default: 1 })
  guestsCount!: number;

  @Column({ name: 'observations', type: 'text', nullable: true })
  observations!: string | null;

  @Column({ name: 'authorization_code', type: 'varchar', length: 80 })
  authorizationCode!: string;

  @Column({ name: 'status', type: 'enum', enum: VisitorStatus, default: VisitorStatus.PENDING })
  status!: VisitorStatus;

  @Column({ name: 'checked_in_at', type: 'datetime', nullable: true })
  checkedInAt!: Date | null;

  @Column({ name: 'checked_out_at', type: 'datetime', nullable: true })
  checkedOutAt!: Date | null;

  @Column({ name: 'cancelled_at', type: 'datetime', nullable: true })
  cancelledAt!: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @ManyToOne(() => PropertyLink, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'property_link_id' })
  propertyLink!: Relation<PropertyLink> | null;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'registered_by_user_id' })
  registeredBy!: Relation<User>;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'validated_by_user_id' })
  validatedBy!: Relation<User> | null;
}
