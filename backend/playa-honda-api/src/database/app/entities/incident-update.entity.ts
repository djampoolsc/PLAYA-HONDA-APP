import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';

import { IncidentStatus } from './enums.js';
import { Incident } from './incident.entity.js';
import { User } from './user.entity.js';

@Entity('incident_updates')
@Index('IDX_incident_updates_incident_id', ['incidentId'])
@Index('IDX_incident_updates_author_user_id', ['authorUserId'])
export class IncidentUpdate {
  @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
  id!: number;

  @Column({ name: 'incident_id', type: 'int' })
  incidentId!: number;

  @Column({ name: 'author_user_id', type: 'int', nullable: true })
  authorUserId!: number | null;

  @Column({ name: 'status', type: 'enum', enum: IncidentStatus, nullable: true })
  status!: IncidentStatus | null;

  @Column({ name: 'message', type: 'text' })
  message!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @ManyToOne(() => Incident, (incident) => incident.updates, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'incident_id' })
  incident!: Relation<Incident>;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'author_user_id' })
  author!: Relation<User> | null;
}
