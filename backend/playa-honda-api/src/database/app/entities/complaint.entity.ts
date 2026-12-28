import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';

import { ComplaintUpdate } from './complaint-update.entity.js';
import { ComplaintStatus } from './enums.js';
import { PropertyLink } from './property-link.entity.js';
import { User } from './user.entity.js';

@Entity('complaints')
@Index('IDX_complaints_user_id', ['userId'])
@Index('IDX_complaints_property_link_id', ['propertyLinkId'])
@Index('IDX_complaints_status', ['status'])
@Index('IDX_complaints_assigned_to_user_id', ['assignedToUserId'])
@Index('IDX_complaints_responded_by_user_id', ['respondedByUserId'])
export class Complaint {
  @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
  id!: number;

  @Column({ name: 'user_id', type: 'int' })
  userId!: number;

  @Column({ name: 'property_link_id', type: 'int', nullable: true })
  propertyLinkId!: number | null;

  @Column({ name: 'category', type: 'varchar', length: 80 })
  category!: string;

  @Column({ name: 'subject', type: 'varchar', length: 200 })
  subject!: string;

  @Column({ name: 'description', type: 'text' })
  description!: string;

  @Column({ name: 'status', type: 'enum', enum: ComplaintStatus, default: ComplaintStatus.REGISTERED })
  status!: ComplaintStatus;

  @Column({ name: 'assigned_to_user_id', type: 'int', nullable: true })
  assignedToUserId!: number | null;

  @Column({ name: 'admin_response', type: 'text', nullable: true })
  adminResponse!: string | null;

  @Column({ name: 'responded_by_user_id', type: 'int', nullable: true })
  respondedByUserId!: number | null;

  @Column({ name: 'responded_at', type: 'datetime', nullable: true })
  respondedAt!: Date | null;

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

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'assigned_to_user_id' })
  assignedTo!: Relation<User> | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'responded_by_user_id' })
  respondedBy!: Relation<User> | null;

  @OneToMany(() => ComplaintUpdate, (update) => update.complaint)
  updates!: Relation<ComplaintUpdate[]>;
}
