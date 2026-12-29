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

import { User } from './user.entity.js';

/** Lectura de medidores de luz y agua de una propiedad, registrada por el personal. */
@Entity('service_readings')
@Index('UQ_service_readings_property_date', ['propertyCode', 'readingDate'], { unique: true })
@Index('IDX_service_readings_recorded_by', ['recordedByUserId'])
export class ServiceReading {
  @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
  id!: number;

  @Column({ name: 'property_code', type: 'varchar', length: 50 })
  propertyCode!: string;

  @Column({ name: 'reading_date', type: 'date' })
  readingDate!: string;

  @Column({ name: 'electricity_reading', type: 'decimal', precision: 12, scale: 2, nullable: true })
  electricityReading!: string | number | null;

  @Column({ name: 'water_reading', type: 'decimal', precision: 12, scale: 2, nullable: true })
  waterReading!: string | number | null;

  @Column({ name: 'electricity_consumption', type: 'decimal', precision: 12, scale: 2, nullable: true })
  electricityConsumption!: string | number | null;

  @Column({ name: 'water_consumption', type: 'decimal', precision: 12, scale: 2, nullable: true })
  waterConsumption!: string | number | null;

  @Column({ name: 'notes', type: 'text', nullable: true })
  notes!: string | null;

  @Column({ name: 'recorded_by_user_id', type: 'int' })
  recordedByUserId!: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'recorded_by_user_id' })
  recordedBy!: Relation<User>;
}
