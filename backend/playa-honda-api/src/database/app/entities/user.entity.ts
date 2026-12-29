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

import { Device } from './device.entity.js';
import { UserStatus } from './enums.js';
import { PasswordResetToken } from './password-reset-token.entity.js';
import { PropertyLink } from './property-link.entity.js';
import { Role } from './role.entity.js';
import { Session } from './session.entity.js';

@Entity('users')
@Index('UQ_users_email', ['email'], { unique: true })
@Index('UQ_users_dni', ['dni'], { unique: true })
@Index('IDX_users_role_id', ['roleId'])
@Index('IDX_users_status', ['status'])
export class User {
  @PrimaryGeneratedColumn({ name: 'id', type: 'int' })
  id!: number;

  @Column({ name: 'role_id', type: 'int' })
  roleId!: number;

  @Column({ name: 'first_name', type: 'varchar', length: 100 })
  firstName!: string;

  @Column({ name: 'last_name', type: 'varchar', length: 100 })
  lastName!: string;

  @Column({ name: 'dni', type: 'varchar', length: 20, nullable: true })
  dni!: string | null;

  @Column({ name: 'email', type: 'varchar', length: 150 })
  email!: string;

  @Column({ name: 'phone', type: 'varchar', length: 30, nullable: true })
  phone!: string | null;

  @Column({ name: 'password_hash', type: 'varchar', length: 255 })
  passwordHash!: string;

  @Column({ name: 'status', type: 'enum', enum: UserStatus, default: UserStatus.PENDING })
  status!: UserStatus;

  @Column({ name: 'last_login_at', type: 'datetime', nullable: true })
  lastLoginAt!: Date | null;

  @Column({ name: 'mfa_enabled', type: 'tinyint', default: false })
  mfaEnabled!: boolean;

  @Column({ name: 'mfa_secret_encrypted', type: 'text', nullable: true })
  mfaSecretEncrypted!: string | null;

  @Column({ name: 'mfa_recovery_codes_hash', type: 'json', nullable: true })
  mfaRecoveryCodesHash!: string[] | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @ManyToOne(() => Role, (role) => role.users, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'role_id' })
  role!: Relation<Role>;

  @OneToMany(() => Session, (session) => session.user)
  sessions!: Relation<Session[]>;

  @OneToMany(() => Device, (device) => device.user)
  devices!: Relation<Device[]>;

  @OneToMany(() => PasswordResetToken, (token) => token.user)
  passwordResetTokens!: Relation<PasswordResetToken[]>;

  @OneToMany(() => PropertyLink, (link) => link.user)
  propertyLinks!: Relation<PropertyLink[]>;
}
