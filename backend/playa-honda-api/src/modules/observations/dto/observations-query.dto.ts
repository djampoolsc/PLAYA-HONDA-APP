import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import { ObservationStatus } from '../../../database/app/entities/enums.js';

export const OBSERVATION_SORT_FIELDS = ['createdAt', 'updatedAt', 'status', 'location'] as const;
export type ObservationSortField = (typeof OBSERVATION_SORT_FIELDS)[number];

export class ObservationsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ObservationStatus, description: 'Filtrar por estado.' })
  @IsOptional()
  @IsEnum(ObservationStatus)
  status?: ObservationStatus;

  @ApiPropertyOptional({ example: 'areas_comunes', description: 'Filtrar por categoría.' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  category?: string;

  @ApiPropertyOptional({
    enum: OBSERVATION_SORT_FIELDS,
    default: 'createdAt',
    description: 'Campo de orden controlado.',
  })
  @IsOptional()
  @IsIn(OBSERVATION_SORT_FIELDS)
  sortBy?: ObservationSortField = 'createdAt';
}
