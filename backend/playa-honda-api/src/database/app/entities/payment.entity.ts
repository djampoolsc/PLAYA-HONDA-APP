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

import { PaymentProvider, PaymentStatus } from './enums.js';
import { Upload } from './upload.entity.js';
import { User } from './user.entity.js';

@Entity('payments')
@Index('IDX_payments_user_status', ['userId', 'status'])
@Index('IDX_payments_receipt_reference', ['receiptReference'])
export class Payment {
  @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
  id!: number;

  @Column({ name: 'user_id', type: 'int' })
  userId!: number;

  @Column({ name: 'receipt_reference', type: 'varchar', length: 100 })
  receiptReference!: string;

  @Column({ name: 'amount', type: 'decimal', precision: 12, scale: 2 })
  amount!: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'PEN' })
  currency!: string;

  @Column({ name: 'provider', type: 'enum', enum: PaymentProvider, default: PaymentProvider.MANUAL })
  provider!: PaymentProvider;

  @Column({ name: 'status', type: 'enum', enum: PaymentStatus, default: PaymentStatus.PENDING })
  status!: PaymentStatus;

  @Column({ name: 'proof_upload_id', type: 'int', nullable: true })
  proofUploadId!: number | null;

  @Column({ name: 'paid_at', type: 'datetime' })
  paidAt!: Date;

  @Column({ name: 'verified_by_user_id', type: 'int', nullable: true })
  verifiedByUserId!: number | null;

  @Column({ name: 'verified_at', type: 'datetime', nullable: true })
  verifiedAt!: Date | null;

  @Column({ name: 'notes', type: 'text', nullable: true })
  notes!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user!: Relation<User>;

  @ManyToOne(() => Upload, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'proof_upload_id' })
  proofUpload!: Relation<Upload> | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'verified_by_user_id' })
  verifiedBy!: Relation<User> | null;
}
