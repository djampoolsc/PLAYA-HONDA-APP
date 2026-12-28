import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { APP_CONNECTION } from '../../database/connection-names.js';
import { Permission } from '../../database/app/entities/permission.entity.js';
import { PropertyLink } from '../../database/app/entities/property-link.entity.js';
import { RolePermission } from '../../database/app/entities/role-permission.entity.js';
import { Role } from '../../database/app/entities/role.entity.js';
import { Session } from '../../database/app/entities/session.entity.js';
import { User } from '../../database/app/entities/user.entity.js';
import { AuditModule } from '../audit/audit.module.js';
import { PermissionsController } from './permissions.controller.js';
import { RolesController } from './roles.controller.js';
import { RolesService } from './roles.service.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [User, Role, RolePermission, Permission, PropertyLink, Session],
      APP_CONNECTION,
    ),
    AuditModule,
  ],
  controllers: [UsersController, RolesController, PermissionsController],
  providers: [UsersService, RolesService],
  exports: [UsersService],
})
export class UsersModule {}
