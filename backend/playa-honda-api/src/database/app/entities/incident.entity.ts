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

import { IncidentPriority, IncidentStatus } from './enums.js';
import { IncidentUpdate } from './incident-update.entity.js';
import { PropertyLink } from './property-link.entity.js';
import { User } from './user.entity.js';

@Entity('incidents')
@Index('IDX_incidents_reported_by_user_id', ['reportedByUserId'])
@Index('IDX_incidents_property_link_id', ['propertyLinkId'])
@Index('IDX_incidents_status', ['status'])
@Index('IDX_incidents_priority', ['priority'])
@Index('IDX_incidents_assigned_to_user_id', ['assignedToUserId'])
export class Incident {
  @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
  id!: number;

  @Column({ name: 'reported_by_user_id', type: 'int' })
  reportedByUserId!: number;

  @Column({ name: 'property_link_id', type: 'int', nullable: true })
  propertyLinkId!: number | null;

  @Column({ name: 'type', type: 'varchar', length: 80 })
  type!: string;

  @Column({ name: 'title', type: 'varchar', length: 200 })
  title!: string;

  @Column({ name: 'description', type: 'text' })
  description!: string;

  @Column({ name: 'location', type: 'varchar', length: 255, nullable: true })
  location!: string | null;

  @Column({ name: 'occurred_at', type: 'datetime' })
  occurredAt!: Date;

  @Column({ name: 'priority', type: 'enum', enum: IncidentPriority, default: IncidentPriority.MEDIUM })
  priority!: IncidentPriority;

  @Column({ name: 'status', type: 'enum', enum: IncidentStatus, default: IncidentStatus.REGISTERED })
  status!: IncidentStatus;

  @Column({ name: 'assigned_to_user_id', type: 'int', nullable: true })
  assignedToUserId!: number | null;

  @Column({ name: 'resolved_at', type: 'datetime', nullable: true })
  resolvedAt!: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'reported_by_user_id' })
  reportedBy!: Relation<User>;

  @ManyToOne(() => PropertyLink, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'property_link_id' })
  propertyLink!: Relation<PropertyLink> | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'assigned_to_user_id' })
  assignedTo!: Relation<User> | null;

  @OneToMany(() => IncidentUpdate, (update) => update.incident)
  updates!: Relation<IncidentUpdate[]>;
}
