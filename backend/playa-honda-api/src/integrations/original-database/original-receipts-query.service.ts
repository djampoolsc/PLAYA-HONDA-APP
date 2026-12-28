import { Injectable } from '@nestjs/common';

import { OriginalDatabaseService, type SqlParameter } from './original-database.service.js';
import type {
  OriginalListResult,
  OriginalReceiptRecord,
  RawReceiptRow,
  ReceiptListOptions,
  ReceiptQueryOptions,
} from './original-database.types.js';
import {
  assertOptionalDateKey,
  normalizeCodes,
  normalizeLimit,
  normalizeOffset,
  placeholders,
  toFiniteNumber,
  toNormalizedCode,
  toNullableText,
} from './original-query.utils.js';

/**
 * Consultas de solo lectura sobre Cuotas (recibos de mantenimiento de la intranet).
 * Las cuotas marcadas con oculto = 'si' no se exponen.
 */
const RECEIPT_SELECT = `
  SELECT c.id_cuota, c.codigo, c.fecha, c.moneda, c.cuota, c.monto_pagado, c.estado,
         c.observacion, c.fecha_cancelado, c.tipo, c.fe_creacion, c.fe_actualizacion
    FROM Cuotas c
`;

const NOT_HIDDEN = "LOWER(TRIM(COALESCE(c.oculto, ''))) <> 'si'";

const RECEIPT_SORT_COLUMNS = {
  issuedAt: 'c.fecha',
  amount: 'c.cuota',
  propertyCode: 'c.codigo',
} as const;

function mapReceipt(row: RawReceiptRow): OriginalReceiptRecord {
  return {
    id: Number(row.id_cuota),
    propertyCode: toNullableText(row.codigo) ?? '',
    issueDate: row.fecha,
    currency: toNormalizedCode(row.moneda),
    amount: toFiniteNumber(row.cuota),
    paidAmount: toFiniteNumber(row.monto_pagado),
    status: toNormalizedCode(row.estado),
    type: toNormalizedCode(row.tipo),
    observation: toNullableText(row.observacion),
    paidAt: row.fecha_cancelado,
    createdAt: row.fe_creacion,
    updatedAt: row.fe_actualizacion,
  };
}

@Injectable()
export class OriginalReceiptsQueryService {
  constructor(private readonly originalDatabase: OriginalDatabaseService) {}

  async listReceiptsByPropertyCodes(
    codes: readonly string[],
    options: ReceiptListOptions = {},
  ): Promise<OriginalListResult<OriginalReceiptRecord>> {
    const normalizedCodes = normalizeCodes(codes);
    if (normalizedCodes.length === 0) {
      return { items: [], total: 0 };
    }
    return this.listReceipts({ ...options, propertyCodes: normalizedCodes });
  }

  /**
   * Lista recibos. Sin `propertyCodes` consulta todas las propiedades (solo para administración).
   * Con `propertyCodes` limitado a códigos no vacíos restringe el resultado a esas propiedades.
   */
  async listReceipts(
    options: ReceiptQueryOptions = {},
  ): Promise<OriginalListResult<OriginalReceiptRecord>> {
    const conditions: string[] = [NOT_HIDDEN];
    const params: SqlParameter[] = [];

    if (options.propertyCodes !== undefined) {
      const codes = normalizeCodes(options.propertyCodes);
      if (codes.length === 0) {
        return { items: [], total: 0 };
      }
      conditions.push(`c.codigo IN (${placeholders(codes.length)})`);
      params.push(...codes);
    }

    const fromDate = assertOptionalDateKey(options.fromDate, 'fromDate');
    if (fromDate) {
      conditions.push('c.fecha >= ?');
      params.push(fromDate);
    }

    const toDate = assertOptionalDateKey(options.toDate, 'toDate');
    if (toDate) {
      conditions.push('c.fecha <= ?');
      params.push(toDate);
    }

    const status = toNormalizedCode(options.status);
    if (status) {
      conditions.push("LOWER(TRIM(COALESCE(c.estado, ''))) = ?");
      params.push(status);
    }

    const currency = toNormalizedCode(options.currency);
    if (currency) {
      conditions.push("LOWER(TRIM(COALESCE(c.moneda, ''))) = ?");
      params.push(currency);
    }

    const where = `WHERE ${conditions.join(' AND ')}`;
    const limit = normalizeLimit(options.limit);
    const offset = normalizeOffset(options.offset);
    const sortColumn =
      RECEIPT_SORT_COLUMNS[options.sortBy ?? 'issuedAt'] ?? RECEIPT_SORT_COLUMNS.issuedAt;
    const direction = options.order === 'asc' ? 'ASC' : 'DESC';

    const countRows = await this.originalDatabase.queryReadOnly<Array<{ total: number | string }>>(
      `SELECT COUNT(*) AS total FROM Cuotas c ${where}`,
      params,
    );
    const rows = await this.originalDatabase.queryReadOnly<RawReceiptRow[]>(
      `${RECEIPT_SELECT} ${where} ORDER BY ${sortColumn} ${direction}, c.id_cuota DESC LIMIT ${limit} OFFSET ${offset}`,
      params,
    );

    return {
      items: rows.map(mapReceipt),
      total: toFiniteNumber(countRows[0]?.total),
    };
  }

  /**
   * Busca un recibo por ID. Si se envían códigos permitidos, limita el resultado a esas propiedades.
   */
  async findReceiptById(
    id: number,
    allowedPropertyCodes?: readonly string[],
  ): Promise<OriginalReceiptRecord | null> {
    if (!Number.isInteger(id) || id <= 0) {
      return null;
    }

    const conditions: string[] = ['c.id_cuota = ?', NOT_HIDDEN];
    const params: SqlParameter[] = [id];

    if (allowedPropertyCodes) {
      const codes = normalizeCodes(allowedPropertyCodes);
      if (codes.length === 0) {
        return null;
      }
      conditions.push(`c.codigo IN (${placeholders(codes.length)})`);
      params.push(...codes);
    }

    const rows = await this.originalDatabase.queryReadOnly<RawReceiptRow[]>(
      `${RECEIPT_SELECT} WHERE ${conditions.join(' AND ')} LIMIT 1`,
      params,
    );
    return rows[0] ? mapReceipt(rows[0]) : null;
  }
}
