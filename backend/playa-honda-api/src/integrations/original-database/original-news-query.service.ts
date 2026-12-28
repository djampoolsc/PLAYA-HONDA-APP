import { Injectable } from '@nestjs/common';

import { OriginalDatabaseService } from './original-database.service.js';
import type {
  OriginalAnnouncementRecord,
  OriginalListOptions,
  OriginalListResult,
  RawAnnouncementRow,
  RawBulletinRow,
} from './original-database.types.js';
import {
  normalizeLimit,
  normalizeOffset,
  toFiniteNumber,
  toNullableText,
} from './original-query.utils.js';

function mapBulletin(row: RawBulletinRow): OriginalAnnouncementRecord {
  return {
    id: Number(row.id_boletin),
    title: toNullableText(row.nombre) ?? 'Boletín informativo',
    publishedAt: row.fe_creacion,
  };
}

function mapAnnouncement(row: RawAnnouncementRow): OriginalAnnouncementRecord {
  return {
    id: Number(row.id_comunicado),
    title: toNullableText(row.nombre) ?? 'Comunicado',
    publishedAt: row.fe_creacion,
  };
}

/**
 * Consultas de solo lectura sobre Boletines y Comunicados de la intranet.
 * Solo devuelve metadatos; no existen rutas de archivo en estas tablas.
 */
@Injectable()
export class OriginalNewsQueryService {
  constructor(private readonly originalDatabase: OriginalDatabaseService) {}

  async listBulletins(
    options: OriginalListOptions = {},
  ): Promise<OriginalListResult<OriginalAnnouncementRecord>> {
    const limit = normalizeLimit(options.limit);
    const offset = normalizeOffset(options.offset);

    const countRows = await this.originalDatabase.queryReadOnly<Array<{ total: number | string }>>(
      'SELECT COUNT(*) AS total FROM Boletines',
    );
    const rows = await this.originalDatabase.queryReadOnly<RawBulletinRow[]>(
      `SELECT b.id_boletin, b.nombre, b.fe_creacion
         FROM Boletines b
        ORDER BY b.fe_creacion DESC, b.id_boletin DESC
        LIMIT ${limit} OFFSET ${offset}`,
    );

    return {
      items: rows.map(mapBulletin),
      total: toFiniteNumber(countRows[0]?.total),
    };
  }

  async findBulletinById(id: number): Promise<OriginalAnnouncementRecord | null> {
    if (!Number.isInteger(id) || id <= 0) {
      return null;
    }

    const rows = await this.originalDatabase.queryReadOnly<RawBulletinRow[]>(
      'SELECT b.id_boletin, b.nombre, b.fe_creacion FROM Boletines b WHERE b.id_boletin = ? LIMIT 1',
      [id],
    );
    return rows[0] ? mapBulletin(rows[0]) : null;
  }

  async listAnnouncements(
    options: OriginalListOptions = {},
  ): Promise<OriginalListResult<OriginalAnnouncementRecord>> {
    const limit = normalizeLimit(options.limit);
    const offset = normalizeOffset(options.offset);

    const countRows = await this.originalDatabase.queryReadOnly<Array<{ total: number | string }>>(
      'SELECT COUNT(*) AS total FROM Comunicados',
    );
    const rows = await this.originalDatabase.queryReadOnly<RawAnnouncementRow[]>(
      `SELECT c.id_comunicado, c.nombre, c.fe_creacion
         FROM Comunicados c
        ORDER BY c.fe_creacion DESC, c.id_comunicado DESC
        LIMIT ${limit} OFFSET ${offset}`,
    );

    return {
      items: rows.map(mapAnnouncement),
      total: toFiniteNumber(countRows[0]?.total),
    };
  }

  async findAnnouncementById(id: number): Promise<OriginalAnnouncementRecord | null> {
    if (!Number.isInteger(id) || id <= 0) {
      return null;
    }

    const rows = await this.originalDatabase.queryReadOnly<RawAnnouncementRow[]>(
      'SELECT c.id_comunicado, c.nombre, c.fe_creacion FROM Comunicados c WHERE c.id_comunicado = ? LIMIT 1',
      [id],
    );
    return rows[0] ? mapAnnouncement(rows[0]) : null;
  }
}
