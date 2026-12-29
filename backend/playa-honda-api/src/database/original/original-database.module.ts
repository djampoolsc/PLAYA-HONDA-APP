import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { TypeOrmModuleOptions } from '@nestjs/typeorm';

import { getDatabaseConfig } from '../../config/database.config.js';
import { ORIGINAL_CONNECTION } from '../connection-names.js';

/**
 * Base de datos original de la intranet de Playa Honda (wevjwbte_playahon_data).
 * Solo lectura: no se registran entidades, no hay migraciones ni synchronize.
 * Las consultas se hacen únicamente con SELECT/SHOW/EXPLAIN/DESCRIBE parametrizados
 * a través de OriginalDatabaseService.
 */
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      name: ORIGINAL_CONNECTION,
      inject: [ConfigService],
      useFactory: (configService: ConfigService): TypeOrmModuleOptions => {
        const db = getDatabaseConfig(configService).original;
        return {
          type: 'mysql',
          host: db.host,
          port: db.port,
          username: db.username,
          password: db.password,
          database: db.database,
          ssl: db.ssl,
          autoLoadEntities: false,
          entities: [],
          synchronize: false,
          migrationsRun: false,
          retryAttempts: db.retryAttempts,
          retryDelay: db.retryDelayMs,
          extra: {
            connectionLimit: db.connectionLimit,
            charset: 'utf8mb4',
            dateStrings: true,
            multipleStatements: false,
          },
          logging: false,
        };
      },
    }),
  ],
  exports: [TypeOrmModule],
})
export class OriginalDatabaseModule {}
