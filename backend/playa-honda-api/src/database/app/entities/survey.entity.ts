import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';

import { SurveyStatus } from './enums.js';
import { User } from './user.entity.js';

export interface SurveyQuestion {
  id: string;
  text: string;
  type: 'single' | 'multiple' | 'text';
  options?: string[];
  required?: boolean;
}

@Entity('surveys')
export class Survey {
  @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
  id!: number;

  @Column({ name: 'title', type: 'varchar', length: 200 })
  title!: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description!: string | null;

  @Column({ name: 'questions', type: 'json' })
  questions!: SurveyQuestion[];

  @Column({ name: 'status', type: 'enum', enum: SurveyStatus, default: SurveyStatus.DRAFT })
  status!: SurveyStatus;

  @Column({ name: 'closes_at', type: 'datetime', nullable: true })
  closesAt!: Date | null;

  @Column({ name: 'created_by_user_id', type: 'int' })
  createdByUserId!: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'created_by_user_id' })
  createdBy!: Relation<User>;
}
