import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';

import { getAuthConfig } from '../../config/auth.config.js';
import { APP_CONNECTION } from '../../database/connection-names.js';
import { PasswordResetToken } from '../../database/app/entities/password-reset-token.entity.js';
import { PropertyLink } from '../../database/app/entities/property-link.entity.js';
import { Role } from '../../database/app/entities/role.entity.js';
import { Session } from '../../database/app/entities/session.entity.js';
import { User } from '../../database/app/entities/user.entity.js';
import { OriginalDatabaseIntegrationModule } from '../../integrations/original-database/original-database.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [User, Role, Session, PasswordResetToken, PropertyLink],
      APP_CONNECTION,
    ),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const auth = getAuthConfig(configService);
        return {
          secret: auth.accessSecret,
          signOptions: {
            expiresIn: auth.accessTtlSeconds,
            issuer: auth.issuer,
            audience: auth.audience,
          },
        };
      },
    }),
    AuditModule,
    OriginalDatabaseIntegrationModule,
  ],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}
