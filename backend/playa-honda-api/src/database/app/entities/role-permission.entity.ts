import {
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';

import { Permission } from './permission.entity.js';
import { Role } from './role.entity.js';

@Entity('role_permissions')
@Index('IDX_role_permissions_permission_id', ['permissionId'])
export class RolePermission {
  @PrimaryColumn({ name: 'role_id', type: 'int' })
  roleId!: number;

  @PrimaryColumn({ name: 'permission_id', type: 'int' })
  permissionId!: number;

  @ManyToOne(() => Role, (role) => role.rolePermissions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'role_id' })
  role!: Relation<Role>;

  @ManyToOne(() => Permission, (permission) => permission.rolePermissions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'permission_id' })
  permission!: Relation<Permission>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
