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

import { StorageDriver } from './enums.js';
import { User } from './user.entity.js';

@Entity('uploads')
@Index('UQ_uploads_stored_name', ['storedName'], { unique: true })
@Index('IDX_uploads_uploader_user_id', ['uploaderUserId'])
export class Upload {
  @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
  id!: number;

  @Column({ name: 'uploader_user_id', type: 'int', nullable: true })
  uploaderUserId!: number | null;

  @Column({ name: 'original_name', type: 'varchar', length: 255 })
  originalName!: string;

  @Column({ name: 'stored_name', type: 'varchar', length: 255 })
  storedName!: string;

  @Column({ name: 'mime_type', type: 'varchar', length: 100 })
  mimeType!: string;

  @Column({ name: 'size_bytes', type: 'int' })
  sizeBytes!: number;

  @Column({ name: 'storage_driver', type: 'enum', enum: StorageDriver, default: StorageDriver.LOCAL })
  storageDriver!: StorageDriver;

  @Column({ name: 'storage_path', type: 'varchar', length: 500 })
  storagePath!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'uploader_user_id' })
  uploader!: Relation<User> | null;
}
