import { Injectable } from '@nestjs/common';

import { OriginalDatabaseService, type SqlParameter } from './original-database.service.js';
import type {
  OriginalListResult,
  OriginalOwnerRecord,
  OriginalPropertyRecord,
  PropertyListOptions,
  RawOwnerRow,
  RawPropertyRow,
} from './original-database.types.js';
import {
  escapeLikePattern,
  normalizeCodes,
  normalizeLimit,
  normalizeOffset,
  placeholders,
  toFiniteNumber,
  toNullableNumber,
  toNullableText,
  toNormalizedCode,
} from './original-query.utils.js';

/**
 * Consultas de solo lectura sobre Propietarios y Propiedades de la intranet.
 * Nunca selecciona las columnas `usuario` ni `clave` (credenciales heredadas).
 */
const OWNER_SELECT = `
  SELECT p.id_propietario, p.documento, p.nombre_completo, p.email, p.telefono, p.estado,
         p.fe_creacion, p.fe_ultimo_acceso, p.fe_actualizado
    FROM Propietarios p
`;

const PROPERTY_SELECT = `
  SELECT pr.codigo, pr.id_propietario, pr.manzana, pr.lote, pr.departamento, pr.partida,
         pr.cuota_soles, pr.cuota_internet,
         p.documento, p.nombre_completo, p.email, p.telefono, p.estado
    FROM Propiedades pr
    INNER JOIN Propietarios p ON p.id_propietario = pr.id_propietario
`;

const PROPERTY_FROM = `
  FROM Propiedades pr
  INNER JOIN Propietarios p ON p.id_propietario = pr.id_propietario
`;

const PROPERTY_SORT_COLUMNS = {
  code: 'pr.codigo',
  block: 'pr.manzana',
  ownerName: 'p.nombre_completo',
  ownerDocument: 'p.documento',
} as const;

function mapOwner(row: RawOwnerRow): OriginalOwnerRecord {
  return {
    ownerId: Number(row.id_propietario),
    document: toNullableText(row.documento),
    fullName: toNullableText(row.nombre_completo),
    email: toNullableText(row.email),
    phone: toNullableText(row.telefono),
    status: toNormalizedCode(row.estado),
    createdAt: row.fe_creacion,
    lastAccessAt: row.fe_ultimo_acceso,
    updatedAt: row.fe_actualizado,
  };
}

function mapProperty(row: RawPropertyRow): OriginalPropertyRecord {
  return {
    propertyCode: toNullableText(row.codigo) ?? '',
    ownerId: Number(row.id_propietario),
    block: toNullableText(row.manzana),
    lot: toNullableNumber(row.lote),
    unit: toNullableNumber(row.departamento),
    registryNumber: toNullableText(row.partida),
    maintenanceFeeSoles: toFiniteNumber(row.cuota_soles),
    internetFee: toFiniteNumber(row.cuota_internet),
    owner: {
      document: toNullableText(row.documento),
      fullName: toNullableText(row.nombre_completo),
      email: toNullableText(row.email),
      phone: toNullableText(row.telefono),
      status: toNormalizedCode(row.estado),
    },
  };
}

@Injectable()
export class OriginalPropertiesQueryService {
  constructor(private readonly originalDatabase: OriginalDatabaseService) {}

  async createProperty(input: {
    codigo: string;
    ownerId?: number;
    ownerDocument?: string;
    ownerName?: string;
    ownerEmail?: string;
    ownerPhone?: string;
    ownerStatus?: 'activo' | 'inactivo' | 'eliminado';
    manzana?: string;
    lote?: number;
    departamento?: number;
    partida?: string;
    cuotaSoles?: number;
    cuotaInternet?: number;
  }): Promise<OriginalPropertyRecord> {
    const codigo = toNullableText(input.codigo);
    if (!codigo) throw new Error('El código de propiedad es obligatorio.');

    await this.originalDatabase.transaction(async (manager) => {
      const duplicate = await manager.query(
        'SELECT codigo FROM Propiedades WHERE codigo = ? LIMIT 1',
        [codigo],
      );
      if (duplicate.length > 0) throw new Error('PROPERTY_CODE_DUPLICATE');

      let ownerId = input.ownerId;
      if (!ownerId) {
        if (!input.ownerDocument || !input.ownerName) {
          throw new Error('OWNER_DETAILS_REQUIRED');
        }
        const ownerResult = await manager.query(
          `INSERT INTO Propietarios
             (documento, nombre_completo, email, telefono, estado, fe_creacion, fe_actualizado)
           VALUES (?, ?, ?, ?, ?, NOW(), NOW())`,
          [
            input.ownerDocument,
            input.ownerName,
            input.ownerEmail ?? null,
            input.ownerPhone ?? null,
            input.ownerStatus ?? 'activo',
          ],
        );
        ownerId = Number(ownerResult.insertId);
      } else {
        const owners = await manager.query(
          'SELECT id_propietario FROM Propietarios WHERE id_propietario = ? LIMIT 1',
          [ownerId],
        );
        if (owners.length === 0) throw new Error('OWNER_NOT_FOUND');
      }

      await manager.query(
        `INSERT INTO Propiedades
           (codigo, id_propietario, manzana, lote, departamento, partida, cuota_soles, cuota_internet)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          codigo,
          ownerId,
          input.manzana ?? null,
          input.lote ?? null,
          input.departamento ?? null,
          input.partida ?? null,
          input.cuotaSoles ?? null,
          input.cuotaInternet ?? null,
        ],
      );
    });
    const property = await this.findPropertyByCode(codigo);
    if (!property) throw new Error('PROPERTY_NOT_FOUND');
    return property;
  }

  async updateProperty(
    propertyCode: string,
    input: {
      codigo?: string;
      ownerId?: number;
      ownerDocument?: string;
      ownerName?: string;
      ownerEmail?: string;
      ownerPhone?: string;
      ownerStatus?: 'activo' | 'inactivo' | 'eliminado';
      manzana?: string;
      lote?: number;
      departamento?: number;
      partida?: string;
      cuotaSoles?: number;
      cuotaInternet?: number;
    },
  ): Promise<OriginalPropertyRecord> {
    const normalizedCode = toNullableText(propertyCode);
    if (!normalizedCode) throw new Error('PROPERTY_NOT_FOUND');

    await this.originalDatabase.transaction(async (manager) => {
      const existingRows = await manager.query(
        'SELECT id_propietario FROM Propiedades WHERE codigo = ? LIMIT 1',
        [normalizedCode],
      );
      if (existingRows.length === 0) throw new Error('PROPERTY_NOT_FOUND');

      let ownerId = Number(existingRows[0].id_propietario);
      if (input.ownerId !== undefined) {
        ownerId = input.ownerId;
        const owners = await manager.query(
          'SELECT id_propietario FROM Propietarios WHERE id_propietario = ? LIMIT 1',
          [ownerId],
        );
        if (owners.length === 0) throw new Error('OWNER_NOT_FOUND');
      }

      if (
        input.ownerDocument !== undefined ||
        input.ownerName !== undefined ||
        input.ownerEmail !== undefined ||
        input.ownerPhone !== undefined ||
        input.ownerStatus !== undefined
      ) {
        await manager.query(
          `UPDATE Propietarios
             SET documento = COALESCE(?, documento),
                 nombre_completo = COALESCE(?, nombre_completo),
                 email = COALESCE(?, email),
                 telefono = COALESCE(?, telefono),
                 estado = COALESCE(?, estado),
                 fe_actualizado = NOW()
           WHERE id_propietario = ?`,
          [
            input.ownerDocument ?? null,
            input.ownerName ?? null,
            input.ownerEmail ?? null,
            input.ownerPhone ?? null,
            input.ownerStatus ?? null,
            ownerId,
          ],
        );
      }

      const nextCode = input.codigo ? toNullableText(input.codigo) : normalizedCode;
      if (!nextCode) throw new Error('PROPERTY_NOT_FOUND');
      if (nextCode !== normalizedCode) {
        const duplicate = await manager.query(
          'SELECT codigo FROM Propiedades WHERE codigo = ? LIMIT 1',
          [nextCode],
        );
        if (duplicate.length > 0) throw new Error('PROPERTY_CODE_DUPLICATE');
      }

      await manager.query(
        `UPDATE Propiedades
           SET codigo = ?,
               id_propietario = ?,
               manzana = COALESCE(?, manzana),
               lote = COALESCE(?, lote),
               departamento = COALESCE(?, departamento),
               partida = COALESCE(?, partida),
               cuota_soles = COALESCE(?, cuota_soles),
               cuota_internet = COALESCE(?, cuota_internet)
         WHERE codigo = ?`,
        [
          nextCode,
          ownerId,
          input.manzana ?? null,
          input.lote ?? null,
          input.departamento ?? null,
          input.partida ?? null,
          input.cuotaSoles ?? null,
          input.cuotaInternet ?? null,
          normalizedCode,
        ],
      );
    });

    const nextCode = input.codigo ? toNullableText(input.codigo) : normalizedCode;
    const result = await this.findPropertyByCode(nextCode!);
    if (!result) throw new Error('PROPERTY_NOT_FOUND');
    return result;
  }

  async deleteProperty(propertyCode: string): Promise<void> {
    const normalizedCode = toNullableText(propertyCode);
    if (!normalizedCode) throw new Error('PROPERTY_NOT_FOUND');
    await this.originalDatabase.transaction(async (manager) => {
      const result = await manager.query(
        'DELETE FROM Propiedades WHERE codigo = ?',
        [normalizedCode],
      );
      if (Number(result.affectedRows ?? 0) === 0) throw new Error('PROPERTY_NOT_FOUND');
    });
  }

  async listProperties(
    options: PropertyListOptions = {},
  ): Promise<OriginalListResult<OriginalPropertyRecord>> {
    const conditions: string[] = [];
    const params: SqlParameter[] = [];

    if (options.propertyCodes !== undefined) {
      const codes = normalizeCodes(options.propertyCodes);
      if (codes.length === 0) {
        return { items: [], total: 0 };
      }
      conditions.push(`pr.codigo IN (${placeholders(codes.length)})`);
      params.push(...codes);
    }

    if (options.ownerId !== undefined) {
      conditions.push('pr.id_propietario = ?');
      params.push(options.ownerId);
    }

    const ownerDocument = toNullableText(options.ownerDocument);
    if (ownerDocument) {
      conditions.push('p.documento = ?');
      params.push(ownerDocument);
    }

    const block = toNullableText(options.block);
    if (block) {
      conditions.push('pr.manzana = ?');
      params.push(block);
    }

    const search = toNullableText(options.search);
    if (search) {
      const term = `%${escapeLikePattern(search)}%`;
      conditions.push(
        "(pr.codigo LIKE ? ESCAPE '!' OR pr.partida LIKE ? ESCAPE '!' OR p.documento LIKE ? ESCAPE '!' OR p.nombre_completo LIKE ? ESCAPE '!')",
      );
      params.push(term, term, term, term);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const limit = normalizeLimit(options.limit);
    const offset = normalizeOffset(options.offset);
    const sortColumn =
      PROPERTY_SORT_COLUMNS[options.sortBy ?? 'code'] ?? PROPERTY_SORT_COLUMNS.code;
    const direction = options.order === 'desc' ? 'DESC' : 'ASC';

    const countRows = await this.originalDatabase.queryReadOnly<Array<{ total: number | string }>>(
      `SELECT COUNT(*) AS total ${PROPERTY_FROM} ${where}`,
      params,
    );
    const rows = await this.originalDatabase.queryReadOnly<RawPropertyRow[]>(
      `${PROPERTY_SELECT} ${where} ORDER BY ${sortColumn} ${direction}, pr.codigo ASC LIMIT ${limit} OFFSET ${offset}`,
      params,
    );

    return {
      items: rows.map(mapProperty),
      total: toFiniteNumber(countRows[0]?.total),
    };
  }

  async findPropertyByCode(code: string): Promise<OriginalPropertyRecord | null> {
    const normalized = toNullableText(code);
    if (!normalized) {
      return null;
    }

    const rows = await this.originalDatabase.queryReadOnly<RawPropertyRow[]>(
      `${PROPERTY_SELECT} WHERE pr.codigo = ? ORDER BY pr.codigo LIMIT 1`,
      [normalized],
    );
    return rows[0] ? mapProperty(rows[0]) : null;
  }

  async findPropertyByCodeOrPartida(lookup: string): Promise<OriginalPropertyRecord | null> {
    const normalized = toNullableText(lookup);
    if (!normalized) {
      return null;
    }

    const rows = await this.originalDatabase.queryReadOnly<RawPropertyRow[]>(
      `${PROPERTY_SELECT} WHERE pr.codigo = ? OR pr.partida = ? ORDER BY pr.codigo LIMIT 1`,
      [normalized, normalized],
    );
    return rows[0] ? mapProperty(rows[0]) : null;
  }

  async listPropertiesByOwnerId(ownerId: number): Promise<OriginalPropertyRecord[]> {
    if (!Number.isInteger(ownerId) || ownerId <= 0) {
      return [];
    }

    const rows = await this.originalDatabase.queryReadOnly<RawPropertyRow[]>(
      `${PROPERTY_SELECT} WHERE pr.id_propietario = ? ORDER BY pr.codigo LIMIT 100`,
      [ownerId],
    );
    return rows.map(mapProperty);
  }

  async listPropertiesByCodes(codes: readonly string[]): Promise<OriginalPropertyRecord[]> {
    const normalized = normalizeCodes(codes);
    if (normalized.length === 0) {
      return [];
    }

    const rows = await this.originalDatabase.queryReadOnly<RawPropertyRow[]>(
      `${PROPERTY_SELECT} WHERE pr.codigo IN (${placeholders(normalized.length)}) ORDER BY pr.codigo LIMIT 100`,
      normalized,
    );
    return rows.map(mapProperty);
  }

  async listPropertiesByDocument(document: string): Promise<OriginalPropertyRecord[]> {
    const normalized = toNullableText(document);
    if (!normalized) {
      return [];
    }

    const rows = await this.originalDatabase.queryReadOnly<RawPropertyRow[]>(
      `${PROPERTY_SELECT} WHERE p.documento = ? ORDER BY pr.codigo LIMIT 100`,
      [normalized],
    );
    return rows.map(mapProperty);
  }

  async findOwnerById(ownerId: number): Promise<OriginalOwnerRecord | null> {
    if (!Number.isInteger(ownerId) || ownerId <= 0) {
      return null;
    }

    const rows = await this.originalDatabase.queryReadOnly<RawOwnerRow[]>(
      `${OWNER_SELECT} WHERE p.id_propietario = ? LIMIT 1`,
      [ownerId],
    );
    return rows[0] ? mapOwner(rows[0]) : null;
  }

  async findOwnerByDocument(document: string): Promise<OriginalOwnerRecord | null> {
    const normalized = toNullableText(document);
    if (!normalized) {
      return null;
    }

    const rows = await this.originalDatabase.queryReadOnly<RawOwnerRow[]>(
      `${OWNER_SELECT} WHERE p.documento = ? ORDER BY p.id_propietario LIMIT 1`,
      [normalized],
    );
    return rows[0] ? mapOwner(rows[0]) : null;
  }

  /**
   * Busca un propietario activo por documento y código/partida de propiedad.
   * Se usa en el registro de usuarios para verificar el vínculo solicitado.
   */
  async findActiveOwnership(
    document: string,
    propertyLookup: string,
  ): Promise<OriginalPropertyRecord | null> {
    const normalizedDocument = toNullableText(document);
    const normalizedLookup = toNullableText(propertyLookup);
    if (!normalizedDocument || !normalizedLookup) {
      return null;
    }

    const rows = await this.originalDatabase.queryReadOnly<RawPropertyRow[]>(
      `${PROPERTY_SELECT}
        WHERE p.documento = ?
          AND (pr.codigo = ? OR pr.partida = ?)
          AND LOWER(TRIM(COALESCE(p.estado, ''))) = 'activo'
        ORDER BY pr.codigo
        LIMIT 1`,
      [normalizedDocument, normalizedLookup, normalizedLookup],
    );
    return rows[0] ? mapProperty(rows[0]) : null;
  }
}
