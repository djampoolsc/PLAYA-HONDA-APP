import {
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
import {
  combineDateRanges,
  firstDayOfMonthKey,
  lastDayOfPreviousMonthKey,
  periodToDateRange,
} from '../../common/utils/date-period.js';
import {
  buildPaginationMeta,
  buildPaginatedResult,
  getPaginationParams,
  type PaginatedResult,
} from '../../common/utils/pagination.js';
import type { ReceiptListOptions } from '../../integrations/original-database/original-database.types.js';
import { OriginalReceiptsQueryService } from '../../integrations/original-database/original-receipts-query.service.js';
import { PropertyAccessService } from '../properties/property-access.service.js';
import type { ReceiptsQueryDto, ReceiptStatus } from './dto/receipts-query.dto.js';
import { toReceiptDto, type ReceiptDto } from './receipts.mapper.js';

@Injectable()
export class ReceiptsService {
  private readonly logger = new Logger(ReceiptsService.name);

  constructor(
    private readonly receiptsQuery: OriginalReceiptsQueryService,
    private readonly propertyAccess: PropertyAccessService,
  ) {}

  async list(
    actor: AuthenticatedUser,
    query: ReceiptsQueryDto,
  ): Promise<PaginatedResult<ReceiptDto>> {
    const { page, limit, skip, take } = getPaginationParams(query);
    const scope = await this.propertyAccess.resolveReadScope(actor, query.propertyCode);

    if (scope.propertyCodes !== undefined && scope.propertyCodes.length === 0) {
      return buildPaginatedResult([], 0, page, limit);
    }

    const dates = this.resolveDateRange(query.period, query.status);
    if (!dates) {
      return buildPaginatedResult([], 0, page, limit);
    }

    // 'cancelado' es pagado en la base original. 'vencido' y 'pendiente' se derivan de la fecha.
    const integrationStatus =
      query.status === 'pagado' ? 'cancelado' : query.status ? 'pendiente' : undefined;
    const currency =
      query.currency === 'USD' ? 'dolares' : query.currency === 'PEN' ? 'soles' : undefined;

    const options: ReceiptListOptions = {
      fromDate: dates.fromDate,
      toDate: dates.toDate,
      status: integrationStatus,
      currency,
      sortBy: query.sortBy ?? 'issuedAt',
      order: query.order === 'asc' ? 'asc' : 'desc',
      limit: take,
      offset: skip,
    };

    try {
      const result =
        scope.propertyCodes !== undefined
          ? await this.receiptsQuery.listReceiptsByPropertyCodes(scope.propertyCodes, options)
          : await this.receiptsQuery.listReceipts(options);

      return {
        items: result.items.map((item) => toReceiptDto(item)),
        meta: buildPaginationMeta(result.total, page, limit),
      };
    } catch (error) {
      this.logger.error('No se pudo consultar los recibos en la base original', {
        error: error instanceof Error ? error.message : String(error),
      });
      throw new ServiceUnavailableException(
        'No se pudo consultar los recibos en este momento.',
      );
    }
  }

  async getById(actor: AuthenticatedUser, id: number): Promise<ReceiptDto> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new NotFoundException('El recibo no existe.');
    }

    let allowedCodes: string[] | undefined;
    if (!this.propertyAccess.canAccessAllProperties(actor)) {
      allowedCodes = await this.propertyAccess.getVerifiedPropertyCodes(actor.id);
      if (allowedCodes.length === 0) {
        throw new NotFoundException('El recibo no existe.');
      }
    }

    let record;
    try {
      record = await this.receiptsQuery.findReceiptById(id, allowedCodes);
    } catch (error) {
      this.logger.error('No se pudo consultar el recibo en la base original', {
        error: error instanceof Error ? error.message : String(error),
      });
      throw new ServiceUnavailableException(
        'No se pudo consultar el recibo en este momento.',
      );
    }

    if (!record) {
      throw new NotFoundException('El recibo no existe.');
    }

    return toReceiptDto(record);
  }

  private resolveDateRange(
    period: string | undefined,
    status: ReceiptStatus | undefined,
  ): { fromDate?: string; toDate?: string } | null {
    const periodRange = period ? periodToDateRange(period) : {};
    let statusRange: { fromDate?: string; toDate?: string } = {};

    if (status === 'vencido') {
      statusRange = { toDate: lastDayOfPreviousMonthKey() };
    } else if (status === 'pendiente') {
      statusRange = { fromDate: firstDayOfMonthKey() };
    }

    return combineDateRanges([periodRange, statusRange]);
  }
}
