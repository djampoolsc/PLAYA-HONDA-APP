import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { AUDIT_ACTIONS } from '../../common/constants/audit-actions.constants.js';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
import {
  formatPeriodLabel,
  isValidDateKey,
  periodToDateRange,
  toDateKey,
  todayKey,
} from '../../common/utils/date-period.js';
import {
  buildPaginationMeta,
  buildPaginatedResult,
  getPaginationParams,
  type PaginatedResult,
} from '../../common/utils/pagination.js';
import type { RequestContext } from '../../common/utils/request-context.js';
import { APP_CONNECTION } from '../../database/connection-names.js';
import { ServiceReading } from '../../database/app/entities/service-reading.entity.js';
import type { ServiceReadingListOptions } from '../../integrations/original-database/original-database.types.js';
import { OriginalPropertiesQueryService } from '../../integrations/original-database/original-properties-query.service.js';
import { OriginalServicesQueryService } from '../../integrations/original-database/original-services-query.service.js';
import { AuditService } from '../audit/audit.service.js';
import { PropertyAccessService } from '../properties/property-access.service.js';
import type { CreateServiceReadingDto } from './dto/create-service-reading.dto.js';
import type { UpdateServiceReadingDto } from './dto/update-service-reading.dto.js';
import type { RecordedReadingsQueryDto } from './dto/recorded-readings-query.dto.js';
import type { ServicesQueryDto } from './dto/services-query.dto.js';
import { normalizePropertyQr } from './property-qr.util.js';
import {
  toAppReadingListItem,
  toNullableNumber,
  toOriginalReadingListItem,
  toServiceReadingDto,
} from './recorded-readings.mapper.js';
import type {
  PropertyReadingContextDto,
  ServiceReadingDto,
  ServiceReadingListItemDto,
} from './recorded-readings.types.js';
import { toUtilityReadingDto, type UtilityReadingDto, type UtilityType } from './services.mapper.js';

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Clave propiedad+fecha: una lectura de la app reemplaza a la del historial original del mismo día. */
function readingKey(propertyCode: string, readingDate: string): string {
  return `${propertyCode}|${toDateKey(readingDate)}`;
}

function sortKey(value: string | Date | null | undefined): string {
  if (value === null || value === undefined) return '';
  return value instanceof Date ? value.toISOString() : String(value);
}

/** Une el historial original con las lecturas de la app, sin duplicar propiedad+fecha. */
function mergeByPropertyAndDate<T extends { propertyCode: string; readingDate: string }>(
  original: T[],
  app: T[],
): T[] {
  const byKey = new Map<string, T>();
  for (const item of original) {
    byKey.set(readingKey(item.propertyCode, item.readingDate), item);
  }
  for (const item of app) {
    byKey.set(readingKey(item.propertyCode, item.readingDate), item);
  }
  return [...byKey.values()];
}

function countOverlap<T extends { propertyCode: string; readingDate: string }>(a: T[], b: T[]): number {
  const keys = new Set(b.map((item) => readingKey(item.propertyCode, item.readingDate)));
  return a.filter((item) => keys.has(readingKey(item.propertyCode, item.readingDate))).length;
}

@Injectable()
export class ServicesService {
  private readonly logger = new Logger(ServicesService.name);

  constructor(
    @InjectRepository(ServiceReading, APP_CONNECTION)
    private readonly readingsRepository: Repository<ServiceReading>,
    @InjectDataSource(APP_CONNECTION)
    private readonly dataSource: DataSource,
    private readonly servicesQuery: OriginalServicesQueryService,
    private readonly originalProperties: OriginalPropertiesQueryService,
    private readonly propertyAccess: PropertyAccessService,
    private readonly auditService: AuditService,
  ) {}

  async getReadings(
    utility: UtilityType,
    actor: AuthenticatedUser,
    query: ServicesQueryDto,
  ): Promise<PaginatedResult<UtilityReadingDto>> {
    const { page, limit, skip, take } = getPaginationParams(query);
    const requestedCode = query.propertyCode?.trim()
      ? normalizePropertyQr(query.propertyCode)
      : undefined;
    const scope = await this.propertyAccess.resolveReadScope(actor, requestedCode);

    if (scope.propertyCodes !== undefined && scope.propertyCodes.length === 0) {
      return buildPaginatedResult([], 0, page, limit);
    }

    const periodRange: { fromDate?: string; toDate?: string } = query.period
      ? periodToDateRange(query.period)
      : {};
    const sortBy = query.sortBy ?? 'readingDate';
    const order = query.order === 'asc' ? 'asc' : 'desc';
    // Se pide la misma ventana a ambas fuentes y luego se une, ordena y pagina.
    const windowSize = skip + take;

    const options: ServiceReadingListOptions = {
      fromDate: periodRange.fromDate,
      toDate: periodRange.toDate,
      utility,
      sortBy,
      order,
      limit: windowSize,
      offset: 0,
    };

    let originalTotal = 0;
    let originalItems: UtilityReadingDto[] = [];
    try {
      const result =
        scope.propertyCodes !== undefined
          ? await this.servicesQuery.listServiceReadingsByPropertyCodes(
              scope.propertyCodes,
              options,
            )
          : await this.servicesQuery.listServiceReadings(options);
      originalTotal = result.total;
      originalItems = result.items.map((item) => toUtilityReadingDto(item, utility));
    } catch (error) {
      this.logger.warn('No se pudo consultar el historial de la base original', {
        error: error instanceof Error ? error.message : String(error),
      });
    }

    const appReadings = await this.findAppReadings({
      utility,
      propertyCode: requestedCode,
      propertyCodes: scope.propertyCodes,
      fromDate: periodRange.fromDate,
      toDate: periodRange.toDate,
    });
    const appItems = appReadings.map((reading) => this.toAppUtilityReading(reading, utility));

    const merged = mergeByPropertyAndDate(originalItems, appItems);
    merged.sort((a, b) => {
      const primary =
        sortBy === 'propertyCode'
          ? a.propertyCode.localeCompare(b.propertyCode)
          : a.readingDate.localeCompare(b.readingDate);
      if (primary !== 0) return order === 'asc' ? primary : -primary;
      const secondary =
        sortBy === 'propertyCode'
          ? a.readingDate.localeCompare(b.readingDate)
          : a.propertyCode.localeCompare(b.propertyCode);
      if (secondary !== 0) return order === 'asc' ? secondary : -secondary;
      return b.id.localeCompare(a.id);
    });

    const items = merged.slice(skip, skip + take);
    const duplicateCount = countOverlap(appItems, originalItems);
    const total = Math.max(merged.length, originalTotal + appItems.length - duplicateCount);
    return { items, meta: buildPaginationMeta(total, page, limit) };
  }

  /** Lecturas registradas en la app que cumplen los filtros indicados. */
  private async findAppReadings(filters: {
    utility?: UtilityType;
    propertyCode?: string;
    propertyCodes?: readonly string[];
    fromDate?: string;
    toDate?: string;
  }): Promise<ServiceReading[]> {
    if (filters.propertyCodes !== undefined && filters.propertyCodes.length === 0) {
      return [];
    }
    const qb = this.readingsRepository
      .createQueryBuilder('reading')
      .leftJoinAndSelect('reading.recordedBy', 'recordedBy');
    if (filters.propertyCode) {
      qb.andWhere('reading.propertyCode = :propertyCode', {
        propertyCode: filters.propertyCode,
      });
    }
    if (filters.propertyCodes !== undefined) {
      qb.andWhere('reading.propertyCode IN (:...codes)', { codes: [...filters.propertyCodes] });
    }
    if (filters.utility === 'electricity') {
      qb.andWhere('reading.electricityReading IS NOT NULL');
    } else if (filters.utility === 'water') {
      qb.andWhere('reading.waterReading IS NOT NULL');
    }
    if (filters.fromDate) {
      qb.andWhere('reading.readingDate >= :fromDate', { fromDate: filters.fromDate });
    }
    if (filters.toDate) {
      qb.andWhere('reading.readingDate <= :toDate', { toDate: filters.toDate });
    }
    return qb.getMany();
  }

  /** Convierte una lectura registrada en la app al formato de lectura de servicio. */
  private toAppUtilityReading(reading: ServiceReading, utility: UtilityType): UtilityReadingDto {
    const readingDate = toDateKey(String(reading.readingDate));
    const currentReading =
      toNullableNumber(utility === 'water' ? reading.waterReading : reading.electricityReading) ?? 0;
    const recordedConsumption = toNullableNumber(
      utility === 'water' ? reading.waterConsumption : reading.electricityConsumption,
    );
    const previousReading =
      recordedConsumption !== null
        ? round2(Math.max(0, currentReading - recordedConsumption))
        : currentReading;
    const consumption =
      recordedConsumption !== null
        ? recordedConsumption
        : round2(currentReading - previousReading);

    return {
      id: `${utility}-r${reading.id}`,
      utility,
      propertyCode: reading.propertyCode,
      period: formatPeriodLabel(readingDate),
      monthKey: readingDate.slice(0, 7),
      readingDate,
      previousReading,
      currentReading,
      consumption,
      amount: null,
      costPerUnit: null,
      internetAmount: null,
      paidAmount: null,
      paidAt: null,
      status: 'validada',
      ...(reading.notes ? { note: reading.notes } : {}),
    };
  }

  /** Devuelve la propiedad, sus últimas lecturas y el registro de hoy (si existe) para el formulario del QR. */
  async getPropertyContext(rawCode: string): Promise<PropertyReadingContextDto> {
    const propertyCode = normalizePropertyQr(rawCode);
    if (!propertyCode || propertyCode.length > 50) {
      throw new NotFoundException('Propiedad no encontrada.');
    }

    let property;
    try {
      property = await this.originalProperties.findPropertyByCode(propertyCode);
    } catch (error) {
      this.logger.error('No se pudo consultar la propiedad en la base original', {
        error: error instanceof Error ? error.message : String(error),
      });
      throw new ServiceUnavailableException('No se pudo consultar la propiedad en este momento.');
    }
    if (!property) {
      throw new NotFoundException('Propiedad no encontrada. Verifica el código del QR.');
    }

    const [previous, todayReading] = await Promise.all([
      this.resolvePreviousReadings(propertyCode),
      this.readingsRepository.findOne({
        where: { propertyCode, readingDate: todayKey() },
        relations: { recordedBy: true },
      }),
    ]);

    return {
      property: {
        codigo: property.propertyCode,
        manzana: property.block ?? '',
        lote: property.lot !== null ? String(property.lot) : '',
        departamento: property.unit ?? 0,
        propietarioNombre: property.owner.fullName ?? '',
      },
      previous,
      todayReading: todayReading ? toServiceReadingDto(todayReading) : null,
    };
  }

  async record(
    actor: AuthenticatedUser,
    dto: CreateServiceReadingDto,
    context?: RequestContext,
  ): Promise<ServiceReadingDto> {
    const propertyCode = normalizePropertyQr(dto.propertyCode);
    if (!propertyCode || propertyCode.length > 50) {
      throw new BadRequestException('El código de propiedad es obligatorio.');
    }

    if (dto.electricityReading === undefined && dto.waterReading === undefined) {
      throw new BadRequestException('Ingresa al menos la lectura de luz o la de agua.');
    }

    const readingDate = (dto.readingDate ?? todayKey()).trim();
    if (!isValidDateKey(readingDate)) {
      throw new BadRequestException('La fecha de lectura no es válida.');
    }
    if (readingDate > todayKey()) {
      throw new BadRequestException('La fecha de lectura no puede ser futura.');
    }

    let property;
    try {
      property = await this.originalProperties.findPropertyByCode(propertyCode);
    } catch (error) {
      this.logger.error('No se pudo consultar la propiedad en la base original', {
        error: error instanceof Error ? error.message : String(error),
      });
      throw new ServiceUnavailableException('No se pudo consultar la propiedad en este momento.');
    }
    if (!property) {
      throw new NotFoundException('Propiedad no encontrada. Verifica el código del QR.');
    }

    const existing = await this.readingsRepository.findOne({
      where: { propertyCode: property.propertyCode, readingDate },
    });
    if (existing) {
      throw new ConflictException(
        `Ya existe una lectura registrada para la propiedad ${property.propertyCode} en la fecha ${readingDate}.`,
      );
    }

    const previous = await this.resolvePreviousReadings(property.propertyCode, readingDate);
    const validateAgainstPrevious = (
      label: string,
      current: number | undefined,
      before: number | null,
    ): number | null => {
      if (current === undefined) {
        return null;
      }
      if (before !== null && current < before) {
        throw new BadRequestException(
          `La lectura de ${label} (${current}) no puede ser menor a la anterior (${before}).`,
        );
      }
      return before !== null ? round2(current - before) : null;
    };

    const electricityConsumption = validateAgainstPrevious(
      'luz',
      dto.electricityReading,
      previous.electricityReading,
    );
    const waterConsumption = validateAgainstPrevious(
      'agua',
      dto.waterReading,
      previous.waterReading,
    );
    const notes = dto.notes?.trim() || null;

    const readingId = await this.dataSource.transaction(async (manager) => {
      const created = manager.create(ServiceReading, {
        propertyCode: property.propertyCode,
        readingDate,
        electricityReading: dto.electricityReading ?? null,
        waterReading: dto.waterReading ?? null,
        electricityConsumption,
        waterConsumption,
        notes,
        recordedByUserId: actor.id,
      });
      await manager.save(created);

      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.SERVICE_READING_RECORDED,
        module: 'services',
        entityType: 'ServiceReading',
        entityId: created.id,
        description: `Lectura de servicios registrada para la propiedad ${property.propertyCode}`,
        metadata: {
          propertyCode: property.propertyCode,
          readingDate,
          electricityReading: dto.electricityReading ?? null,
          waterReading: dto.waterReading ?? null,
          electricityConsumption,
          waterConsumption,
        },
        context,
        manager,
      });

      return created.id;
    });

    const saved = await this.readingsRepository.findOne({
      where: { id: readingId },
      relations: { recordedBy: true },
    });
    if (!saved) {
      throw new NotFoundException('Lectura registrada no encontrada.');
    }
    return toServiceReadingDto(saved);
  }

  /** Consulta una lectura registrada por su identificador. */
  async getRecordedById(id: number): Promise<ServiceReadingDto> {
    const reading = await this.readingsRepository.findOne({
      where: { id },
      relations: { recordedBy: true },
    });
    if (!reading) {
      throw new NotFoundException('Lectura no encontrada.');
    }
    return toServiceReadingDto(reading);
  }

  /** Edita una lectura registrada y recalcula su consumo contra la lectura anterior. */
  async update(
    actor: AuthenticatedUser,
    id: number,
    dto: UpdateServiceReadingDto,
    context?: RequestContext,
  ): Promise<ServiceReadingDto> {
    const reading = await this.readingsRepository.findOne({
      where: { id },
      relations: { recordedBy: true },
    });
    if (!reading) {
      throw new NotFoundException('Lectura no encontrada.');
    }

    const propertyCode = normalizePropertyQr(dto.propertyCode ?? reading.propertyCode);
    if (!propertyCode || propertyCode.length > 50) {
      throw new BadRequestException('El código de propiedad es obligatorio.');
    }

    const readingDate = (dto.readingDate ?? String(reading.readingDate).slice(0, 10)).trim();
    if (!isValidDateKey(readingDate)) {
      throw new BadRequestException('La fecha de lectura no es válida.');
    }
    if (readingDate > todayKey()) {
      throw new BadRequestException('La fecha de lectura no puede ser futura.');
    }

    const electricityReading =
      dto.electricityReading !== undefined
        ? dto.electricityReading
        : toNullableNumber(reading.electricityReading);
    const waterReading =
      dto.waterReading !== undefined ? dto.waterReading : toNullableNumber(reading.waterReading);
    if (electricityReading === null && waterReading === null) {
      throw new BadRequestException('Ingresa al menos la lectura de luz o la de agua.');
    }

    let property;
    try {
      property = await this.originalProperties.findPropertyByCode(propertyCode);
    } catch (error) {
      this.logger.error('No se pudo consultar la propiedad en la base original', {
        error: error instanceof Error ? error.message : String(error),
      });
      throw new ServiceUnavailableException('No se pudo consultar la propiedad en este momento.');
    }
    if (!property) {
      throw new NotFoundException('Propiedad no encontrada. Verifica el código.');
    }

    const duplicate = await this.readingsRepository.findOne({
      where: { propertyCode: property.propertyCode, readingDate },
    });
    if (duplicate && duplicate.id !== reading.id) {
      throw new ConflictException(
        `Ya existe una lectura registrada para la propiedad ${property.propertyCode} en la fecha ${readingDate}.`,
      );
    }

    const previous = await this.resolvePreviousReadings(
      property.propertyCode,
      readingDate,
      reading.id,
    );
    const computeConsumption = (
      label: string,
      current: number | null,
      before: number | null,
    ): number | null => {
      if (current === null) {
        return null;
      }
      if (before !== null && current < before) {
        throw new BadRequestException(
          `La lectura de ${label} (${current}) no puede ser menor a la anterior (${before}).`,
        );
      }
      return before !== null ? round2(current - before) : null;
    };

    const electricityConsumption = computeConsumption(
      'luz',
      electricityReading,
      previous.electricityReading,
    );
    const waterConsumption = computeConsumption('agua', waterReading, previous.waterReading);
    const notes = dto.notes !== undefined ? dto.notes.trim() || null : reading.notes;

    reading.propertyCode = property.propertyCode;
    reading.readingDate = readingDate;
    reading.electricityReading = electricityReading;
    reading.waterReading = waterReading;
    reading.electricityConsumption = electricityConsumption;
    reading.waterConsumption = waterConsumption;
    reading.notes = notes;

    await this.dataSource.transaction(async (manager) => {
      await manager.save(reading);
      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.SERVICE_READING_UPDATED,
        module: 'services',
        entityType: 'ServiceReading',
        entityId: reading.id,
        description: `Lectura de servicios actualizada para la propiedad ${property.propertyCode}`,
        metadata: {
          propertyCode: property.propertyCode,
          readingDate,
          electricityReading,
          waterReading,
          electricityConsumption,
          waterConsumption,
        },
        context,
        manager,
      });
    });

    return this.getRecordedById(reading.id);
  }

  /** Elimina físicamente una lectura registrada. */
  async remove(
    actor: AuthenticatedUser,
    id: number,
    context?: RequestContext,
  ): Promise<{ id: number }> {
    const reading = await this.readingsRepository.findOne({ where: { id } });
    if (!reading) {
      throw new NotFoundException('Lectura no encontrada.');
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.remove(reading);
      await this.auditService.record({
        userId: actor.id,
        action: AUDIT_ACTIONS.SERVICE_READING_DELETED,
        module: 'services',
        entityType: 'ServiceReading',
        entityId: id,
        description: `Lectura de servicios eliminada de la propiedad ${reading.propertyCode}`,
        metadata: {
          propertyCode: reading.propertyCode,
          readingDate: String(reading.readingDate).slice(0, 10),
          electricityReading: toNullableNumber(reading.electricityReading),
          waterReading: toNullableNumber(reading.waterReading),
        },
        context,
        manager,
      });
    });

    return { id };
  }

  /**
   * Listado administrativo unido: lecturas registradas en la app (editables) e historial
   * de la tabla Servicios de la base original (solo lectura).
   */
  async listRecorded(
    query: RecordedReadingsQueryDto,
  ): Promise<PaginatedResult<ServiceReadingListItemDto>> {
    const { page, limit, skip, take } = getPaginationParams(query);
    const propertyCode = query.propertyCode?.trim()
      ? normalizePropertyQr(query.propertyCode)
      : undefined;
    const periodRange: { fromDate?: string; toDate?: string } = query.period
      ? periodToDateRange(query.period)
      : {};
    const sortBy = query.sortBy ?? 'readingDate';
    const order = query.order === 'asc' ? 'asc' : 'desc';
    const windowSize = skip + take;

    const appReadings = await this.findAppReadings({
      propertyCode,
      fromDate: periodRange.fromDate,
      toDate: periodRange.toDate,
    });
    const appItems = appReadings.map(toAppReadingListItem);

    let originalTotal = 0;
    let originalItems: ServiceReadingListItemDto[] = [];
    try {
      const result = await this.servicesQuery.listServiceReadings({
        propertyCodes: propertyCode ? [propertyCode] : undefined,
        fromDate: periodRange.fromDate,
        toDate: periodRange.toDate,
        onlyWithReadings: true,
        sortBy: sortBy === 'propertyCode' ? 'propertyCode' : 'readingDate',
        order,
        limit: windowSize,
        offset: 0,
      });
      originalTotal = result.total;
      originalItems = result.items.map(toOriginalReadingListItem);
    } catch (error) {
      this.logger.warn('No se pudo consultar el historial de servicios de la base original', {
        error: error instanceof Error ? error.message : String(error),
      });
    }

    const merged = mergeByPropertyAndDate(originalItems, appItems);
    merged.sort((a, b) => {
      const primary =
        sortBy === 'propertyCode'
          ? a.propertyCode.localeCompare(b.propertyCode)
          : sortBy === 'createdAt'
            ? sortKey(a.createdAt).localeCompare(sortKey(b.createdAt))
            : a.readingDate.localeCompare(b.readingDate);
      if (primary !== 0) return order === 'asc' ? primary : -primary;
      const secondary =
        sortBy === 'propertyCode'
          ? a.readingDate.localeCompare(b.readingDate)
          : a.propertyCode.localeCompare(b.propertyCode);
      if (secondary !== 0) return order === 'asc' ? secondary : -secondary;
      return b.id.localeCompare(a.id);
    });

    const items = merged.slice(skip, skip + take);
    const duplicateCount = countOverlap(appItems, originalItems);
    const total = Math.max(merged.length, originalTotal + appItems.length - duplicateCount);
    return { items, meta: buildPaginationMeta(total, page, limit) };
  }

  /**
   * Última lectura conocida por medidor: primero las registradas en la app y,
   * si no hay, la última lectura final de la tabla Servicios de la base original.
   */
  private async resolvePreviousReadings(
    propertyCode: string,
    beforeDate?: string,
    excludeId?: number,
  ): Promise<{ electricityReading: number | null; waterReading: number | null }> {
    const qb = this.readingsRepository
      .createQueryBuilder('reading')
      .where('reading.propertyCode = :propertyCode', { propertyCode })
      .orderBy('reading.readingDate', 'DESC')
      .addOrderBy('reading.id', 'DESC');
    if (beforeDate) {
      qb.andWhere('reading.readingDate < :beforeDate', { beforeDate });
    }
    if (excludeId !== undefined) {
      qb.andWhere('reading.id != :excludeId', { excludeId });
    }
    const recent = await qb.take(25).getMany();

    let electricityReading: number | null =
      recent
        .map((reading) => toNullableNumber(reading.electricityReading))
        .find((value) => value !== null) ?? null;
    let waterReading: number | null =
      recent
        .map((reading) => toNullableNumber(reading.waterReading))
        .find((value) => value !== null) ?? null;

    if (electricityReading !== null && waterReading !== null) {
      return { electricityReading, waterReading };
    }

    try {
      const [electricity, water] = await Promise.all([
        electricityReading === null
          ? this.servicesQuery.listServiceReadingsByPropertyCodes([propertyCode], {
              utility: 'electricity',
              sortBy: 'readingDate',
              order: 'desc',
              limit: 1,
            })
          : Promise.resolve(null),
        waterReading === null
          ? this.servicesQuery.listServiceReadingsByPropertyCodes([propertyCode], {
              utility: 'water',
              sortBy: 'readingDate',
              order: 'desc',
              limit: 1,
            })
          : Promise.resolve(null),
      ]);

      if (electricityReading === null && electricity?.items[0]) {
        const item = electricity.items[0].electricity;
        electricityReading = item.readingEnd ?? item.readingStart ?? null;
      }
      if (waterReading === null && water?.items[0]) {
        const item = water.items[0].water;
        waterReading = item.readingEnd ?? item.readingStart ?? null;
      }
    } catch (error) {
      // Si la base original no responde, el formulario sigue funcionando sin lectura anterior.
      this.logger.warn('No se pudieron cargar las lecturas anteriores de la base original', {
        propertyCode,
        error: error instanceof Error ? error.message : String(error),
      });
    }

    return { electricityReading, waterReading };
  }
}
