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

import { UploadEntityType } from './enums.js';
import { Upload } from './upload.entity.js';

/**
 * Asocia un archivo con un reclamo, observación, recomendación o incidencia.
 * entity_id es el id de la entidad indicada por entity_type.
 */
@Entity('upload_attachments')
@Index('UQ_upload_attachments_file_entity', ['fileId', 'entityType', 'entityId'], { unique: true })
@Index('IDX_upload_attachments_entity', ['entityType', 'entityId'])
export class UploadAttachment {
  @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
  id!: number;

  @Column({ name: 'file_id', type: 'int' })
  fileId!: number;

  @Column({ name: 'entity_type', type: 'enum', enum: UploadEntityType })
  entityType!: UploadEntityType;

  @Column({ name: 'entity_id', type: 'int' })
  entityId!: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @ManyToOne(() => Upload, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'file_id' })
  file!: Relation<Upload>;
}
