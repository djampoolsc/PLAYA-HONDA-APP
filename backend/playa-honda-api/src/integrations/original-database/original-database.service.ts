import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, type EntityManager } from 'typeorm';

import { ORIGINAL_CONNECTION } from '../../database/connection-names.js';
import { assertReadOnlySql } from './read-only-sql.js';

export type SqlParameter = string | number | boolean | Date | null | Buffer;

/**
 * Único punto de acceso a la base de datos original.
 * Las consultas siempre son parametrizadas y de solo lectura.
 */
@Injectable()
export class OriginalDatabaseService {
  constructor(
    @InjectDataSource(ORIGINAL_CONNECTION)
    private readonly dataSource: DataSource,
  ) {}

  async queryReadOnly<T = Record<string, unknown>>(
    sql: string,
    params: SqlParameter[] = [],
  ): Promise<T> {
    assertReadOnlySql(sql);
    return this.dataSource.query<T>(sql, params);
  }

  async ping(): Promise<void> {
    await this.dataSource.query('SELECT 1');
  }

  async transaction<T>(operation: (manager: EntityManager) => Promise<T>): Promise<T> {
    return this.dataSource.transaction(operation);
  }
}
