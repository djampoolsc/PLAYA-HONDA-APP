import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { TypeOrmModuleOptions } from '@nestjs/typeorm';

import { getDatabaseConfig } from '../../config/database.config.js';
import { APP_CONNECTION } from '../connection-names.js';
import { APP_ENTITIES } from './entities/index.js';

/**
 * Base de datos propia de la aplicación (playa_honda_app).
 * Lectura y escritura. Las tablas se gestionan con migraciones; synchronize siempre está desactivado.
 */
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      name: APP_CONNECTION,
      inject: [ConfigService],
      useFactory: (configService: ConfigService): TypeOrmModuleOptions => {
        const db = getDatabaseConfig(configService).app;
        return {
          type: 'mysql',
          host: db.host,
          port: db.port,
          username: db.username,
          password: db.password,
          database: db.database,
          ssl: db.ssl,
          autoLoadEntities: false,
          entities: [...APP_ENTITIES],
          synchronize: false,
          migrationsRun: false,
          retryAttempts: db.retryAttempts,
          retryDelay: db.retryDelayMs,
          extra: {
            connectionLimit: db.connectionLimit,
            charset: 'utf8mb4',
            multipleStatements: false,
          },
          logging: false,
        };
      },
    }),
  ],
  exports: [TypeOrmModule],
})
export class AppDatabaseModule {}
