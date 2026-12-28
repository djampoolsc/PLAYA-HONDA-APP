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

import { ObservationStatus } from './enums.js';
import { Observation } from './observation.entity.js';
import { User } from './user.entity.js';

@Entity('observation_updates')
@Index('IDX_observation_updates_observation_id', ['observationId'])
@Index('IDX_observation_updates_author_user_id', ['authorUserId'])
export class ObservationUpdate {
  @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
  id!: number;

  @Column({ name: 'observation_id', type: 'int' })
  observationId!: number;

  @Column({ name: 'author_user_id', type: 'int', nullable: true })
  authorUserId!: number | null;

  @Column({ name: 'status', type: 'enum', enum: ObservationStatus, nullable: true })
  status!: ObservationStatus | null;

  @Column({ name: 'message', type: 'text' })
  message!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @ManyToOne(() => Observation, (observation) => observation.updates, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'observation_id' })
  observation!: Relation<Observation>;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'author_user_id' })
  author!: Relation<User> | null;
}
