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

import { ObservationStatus } from './enums.js';
import { ObservationUpdate } from './observation-update.entity.js';
import { PropertyLink } from './property-link.entity.js';
import { User } from './user.entity.js';

@Entity('observations')
@Index('IDX_observations_user_id', ['userId'])
@Index('IDX_observations_property_link_id', ['propertyLinkId'])
@Index('IDX_observations_status', ['status'])
export class Observation {
  @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
  id!: number;

  @Column({ name: 'user_id', type: 'int' })
  userId!: number;

  @Column({ name: 'property_link_id', type: 'int', nullable: true })
  propertyLinkId!: number | null;

  @Column({ name: 'category', type: 'varchar', length: 80 })
  category!: string;

  @Column({ name: 'description', type: 'text' })
  description!: string;

  @Column({ name: 'location', type: 'varchar', length: 255, nullable: true })
  location!: string | null;

  @Column({
    name: 'status',
    type: 'enum',
    enum: ObservationStatus,
    default: ObservationStatus.REGISTERED,
  })
  status!: ObservationStatus;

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

  @OneToMany(() => ObservationUpdate, (update) => update.observation)
  updates!: Relation<ObservationUpdate[]>;
}
