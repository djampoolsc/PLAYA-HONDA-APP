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

import { Complaint } from './complaint.entity.js';
import { ComplaintStatus } from './enums.js';
import { User } from './user.entity.js';

@Entity('complaint_updates')
@Index('IDX_complaint_updates_complaint_id', ['complaintId'])
@Index('IDX_complaint_updates_author_user_id', ['authorUserId'])
export class ComplaintUpdate {
  @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
  id!: number;

  @Column({ name: 'complaint_id', type: 'int' })
  complaintId!: number;

  @Column({ name: 'author_user_id', type: 'int', nullable: true })
  authorUserId!: number | null;

  @Column({ name: 'status', type: 'enum', enum: ComplaintStatus, nullable: true })
  status!: ComplaintStatus | null;

  @Column({ name: 'message', type: 'text' })
  message!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @ManyToOne(() => Complaint, (complaint) => complaint.updates, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'complaint_id' })
  complaint!: Relation<Complaint>;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'author_user_id' })
  author!: Relation<User> | null;
}
