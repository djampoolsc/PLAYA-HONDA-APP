import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';

import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
import { periodToDateRange } from '../../common/utils/date-period.js';
import {
  buildPaginationMeta,
  buildPaginatedResult,
  getPaginationParams,
  type PaginatedResult,
} from '../../common/utils/pagination.js';
import type { ServiceReadingListOptions } from '../../integrations/original-database/original-database.types.js';
import { OriginalServicesQueryService } from '../../integrations/original-database/original-services-query.service.js';
import { PropertyAccessService } from '../properties/property-access.service.js';
import type { ServicesQueryDto } from './dto/services-query.dto.js';
import { toUtilityReadingDto, type UtilityReadingDto, type UtilityType } from './services.mapper.js';

@Injectable()
export class ServicesService {
  private readonly logger = new Logger(ServicesService.name);

  constructor(
    private readonly servicesQuery: OriginalServicesQueryService,
    private readonly propertyAccess: PropertyAccessService,
  ) {}

  async getReadings(
    utility: UtilityType,
    actor: AuthenticatedUser,
    query: ServicesQueryDto,
  ): Promise<PaginatedResult<UtilityReadingDto>> {
    const { page, limit, skip, take } = getPaginationParams(query);
    const scope = await this.propertyAccess.resolveReadScope(actor, query.propertyCode);

    if (scope.propertyCodes !== undefined && scope.propertyCodes.length === 0) {
      return buildPaginatedResult([], 0, page, limit);
    }

    const periodRange: { fromDate?: string; toDate?: string } = query.period
      ? periodToDateRange(query.period)
      : {};

    const options: ServiceReadingListOptions = {
      fromDate: periodRange.fromDate,
      toDate: periodRange.toDate,
      utility,
      sortBy: query.sortBy ?? 'readingDate',
      order: query.order === 'asc' ? 'asc' : 'desc',
      limit: take,
      offset: skip,
    };

    try {
      const result =
        scope.propertyCodes !== undefined
          ? await this.servicesQuery.listServiceReadingsByPropertyCodes(
              scope.propertyCodes,
              options,
            )
          : await this.servicesQuery.listServiceReadings(options);

      return {
        items: result.items.map((item) => toUtilityReadingDto(item, utility)),
        meta: buildPaginationMeta(result.total, page, limit),
      };
    } catch (error) {
      this.logger.error('No se pudieron consultar las lecturas en la base original', {
        error: error instanceof Error ? error.message : String(error),
      });
      throw new ServiceUnavailableException(
        'No se pudieron consultar las lecturas en este momento.',
      );
    }
  }
}
