import { Injectable } from '@nestjs/common';

import { OriginalDatabaseService, type SqlParameter } from './original-database.service.js';
import type {
  OriginalListResult,
  OriginalServiceReadingRecord,
  RawServiceRow,
  ServiceReadingListOptions,
  ServiceReadingQueryOptions,
} from './original-database.types.js';
import {
  assertOptionalDateKey,
  normalizeCodes,
  normalizeLimit,
  normalizeOffset,
  placeholders,
  toFiniteNumber,
  toNullableNumber,
  toNullableText,
} from './original-query.utils.js';

/**
 * Consultas de solo lectura sobre Servicios (lecturas de agua y electricidad).
 * La tabla Servicios es la fuente principal; Servicios2 y ServiciosDiario se conservan sin uso.
 */
const SERVICE_SELECT = `
  SELECT s.id_servicio, s.codigo, s.fecha, s.luz, s.agua, s.internet, s.monto_pagado,
         s.fecha_pago, s.observaciones, s.fe_creacion, s.fe_actualizacion,
         s.luz_lectura_inicial, s.luz_lectura_final, s.luz_consumo, s.luz_costo_x_kw,
         s.agua_lectura_inicial, s.agua_lectura_final, s.agua_consumo, s.agua_costo_x_m3
    FROM Servicios s
`;

const HAS_WATER = `(
  s.agua_lectura_inicial IS NOT NULL OR s.agua_lectura_final IS NOT NULL OR COALESCE(s.agua_consumo, 0) > 0
)`;

const HAS_ELECTRICITY = `(
  s.luz_lectura_inicial IS NOT NULL OR s.luz_lectura_final IS NOT NULL OR COALESCE(s.luz_consumo, 0) > 0
)`;

const SERVICE_SORT_COLUMNS = {
  readingDate: 's.fecha',
  propertyCode: 's.codigo',
} as const;

function mapServiceReading(row: RawServiceRow): OriginalServiceReadingRecord {
  return {
    id: Number(row.id_servicio),
    propertyCode: toNullableText(row.codigo) ?? '',
    readingDate: row.fecha,
    electricity: {
      amount: toNullableNumber(row.luz),
      readingStart: toNullableNumber(row.luz_lectura_inicial),
      readingEnd: toNullableNumber(row.luz_lectura_final),
      consumption: toNullableNumber(row.luz_consumo),
      costPerUnit: toNullableNumber(row.luz_costo_x_kw),
    },
    water: {
      amount: toNullableNumber(row.agua),
      readingStart: toNullableNumber(row.agua_lectura_inicial),
      readingEnd: toNullableNumber(row.agua_lectura_final),
      consumption: toNullableNumber(row.agua_consumo),
      costPerUnit: toNullableNumber(row.agua_costo_x_m3),
    },
    internetAmount: toNullableNumber(row.internet),
    paidAmount: toNullableNumber(row.monto_pagado),
    paidAt: row.fecha_pago,
    notes: toNullableText(row.observaciones),
    createdAt: row.fe_creacion,
    updatedAt: row.fe_actualizacion,
  };
}

@Injectable()
export class OriginalServicesQueryService {
  constructor(private readonly originalDatabase: OriginalDatabaseService) {}

  async listServiceReadingsByPropertyCodes(
    codes: readonly string[],
    options: ServiceReadingListOptions = {},
  ): Promise<OriginalListResult<OriginalServiceReadingRecord>> {
    const normalizedCodes = normalizeCodes(codes);
    if (normalizedCodes.length === 0) {
      return { items: [], total: 0 };
    }
    return this.listServiceReadings({ ...options, propertyCodes: normalizedCodes });
  }

  /**
   * Lista lecturas de servicios. Sin `propertyCodes` consulta todas las propiedades
   * (solo para administración). `utility` filtra por lecturas de agua o electricidad.
   */
  async listServiceReadings(
    options: ServiceReadingQueryOptions = {},
  ): Promise<OriginalListResult<OriginalServiceReadingRecord>> {
    const conditions: string[] = [];
    const params: SqlParameter[] = [];

    if (options.propertyCodes !== undefined) {
      const codes = normalizeCodes(options.propertyCodes);
      if (codes.length === 0) {
        return { items: [], total: 0 };
      }
      conditions.push(`s.codigo IN (${placeholders(codes.length)})`);
      params.push(...codes);
    }

    if (options.onlyWithReadings) {
      conditions.push(`(${HAS_WATER} OR ${HAS_ELECTRICITY})`);
    }
    if (options.utility === 'water') {
      conditions.push(HAS_WATER);
    } else if (options.utility === 'electricity') {
      conditions.push(HAS_ELECTRICITY);
    }

    const fromDate = assertOptionalDateKey(options.fromDate, 'fromDate');
    if (fromDate) {
      conditions.push('s.fecha >= ?');
      params.push(fromDate);
    }

    const toDate = assertOptionalDateKey(options.toDate, 'toDate');
    if (toDate) {
      conditions.push('s.fecha <= ?');
      params.push(toDate);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const limit = normalizeLimit(options.limit);
    const offset = normalizeOffset(options.offset);
    const sortColumn =
      SERVICE_SORT_COLUMNS[options.sortBy ?? 'readingDate'] ?? SERVICE_SORT_COLUMNS.readingDate;
    const direction = options.order === 'asc' ? 'ASC' : 'DESC';

    const countRows = await this.originalDatabase.queryReadOnly<Array<{ total: number | string }>>(
      `SELECT COUNT(*) AS total FROM Servicios s ${where}`,
      params,
    );
    const rows = await this.originalDatabase.queryReadOnly<RawServiceRow[]>(
      `${SERVICE_SELECT} ${where} ORDER BY ${sortColumn} ${direction}, s.id_servicio DESC LIMIT ${limit} OFFSET ${offset}`,
      params,
    );

    return {
      items: rows.map(mapServiceReading),
      total: toFiniteNumber(countRows[0]?.total),
    };
  }

  /**
   * Busca una lectura por ID. Si se envían códigos permitidos, limita el resultado a esas propiedades.
   */
  async findServiceReadingById(
    id: number,
    allowedPropertyCodes?: readonly string[],
  ): Promise<OriginalServiceReadingRecord | null> {
    if (!Number.isInteger(id) || id <= 0) {
      return null;
    }

    const conditions: string[] = ['s.id_servicio = ?'];
    const params: SqlParameter[] = [id];

    if (allowedPropertyCodes) {
      const codes = normalizeCodes(allowedPropertyCodes);
      if (codes.length === 0) {
        return null;
      }
      conditions.push(`s.codigo IN (${placeholders(codes.length)})`);
      params.push(...codes);
    }

    const rows = await this.originalDatabase.queryReadOnly<RawServiceRow[]>(
      `${SERVICE_SELECT} WHERE ${conditions.join(' AND ')} LIMIT 1`,
      params,
    );
    return rows[0] ? mapServiceReading(rows[0]) : null;
  }
}
