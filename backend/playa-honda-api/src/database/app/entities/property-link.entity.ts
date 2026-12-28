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

import { PropertyLinkStatus, PropertyVerificationMethod } from './enums.js';
import { User } from './user.entity.js';

/**
 * Vínculo entre un usuario de la aplicación y una propiedad de la base original.
 * Solo guarda referencias (id_propietario y codigo); no duplica los datos originales.
 */
@Entity('property_links')
@Index('UQ_property_links_user_property', ['userId', 'originalOwnerId', 'originalPropertyCode'], {
  unique: true,
})
@Index('IDX_property_links_original_property', ['originalOwnerId', 'originalPropertyCode'])
@Index('IDX_property_links_reviewed_by', ['reviewedByUserId'])
export class PropertyLink {
  @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
  id!: number;

  @Column({ name: 'user_id', type: 'int' })
  userId!: number;

  /** id_propietario de la base original. */
  @Column({ name: 'original_owner_id', type: 'int' })
  originalOwnerId!: number;

  /** codigo de la propiedad en la base original. */
  @Column({ name: 'original_property_code', type: 'varchar', length: 50 })
  originalPropertyCode!: string;

  @Column({
    name: 'verification_method',
    type: 'enum',
    enum: PropertyVerificationMethod,
    default: PropertyVerificationMethod.DOCUMENT_AND_PROPERTY,
  })
  verificationMethod!: PropertyVerificationMethod;

  @Column({ name: 'status', type: 'enum', enum: PropertyLinkStatus, default: PropertyLinkStatus.PENDING })
  status!: PropertyLinkStatus;

  @Column({ name: 'reviewed_by_user_id', type: 'int', nullable: true })
  reviewedByUserId!: number | null;

  @Column({ name: 'reviewed_at', type: 'datetime', nullable: true })
  reviewedAt!: Date | null;

  @Column({ name: 'rejection_reason', type: 'varchar', length: 255, nullable: true })
  rejectionReason!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @ManyToOne(() => User, (user) => user.propertyLinks, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: Relation<User>;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'reviewed_by_user_id' })
  reviewedBy!: Relation<User> | null;
}
