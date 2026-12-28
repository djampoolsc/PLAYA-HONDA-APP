import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, IsString, Matches, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import { VisitorStatus } from '../../../database/app/entities/enums.js';

export const VISITOR_SORT_FIELDS = ['createdAt', 'visitDate', 'fullName', 'status'] as const;
export type VisitorSortField = (typeof VISITOR_SORT_FIELDS)[number];

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export class VisitorsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: VisitorStatus, description: 'Filtrar por estado.' })
  @IsOptional()
  @IsEnum(VisitorStatus)
  status?: VisitorStatus;

  @ApiPropertyOptional({ example: 12, minimum: 1, description: 'Filtrar por vínculo de propiedad.' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  propertyLinkId?: number;

  @ApiPropertyOptional({ example: '103', description: 'Filtrar por código de propiedad.' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  propertyCode?: string;

  @ApiPropertyOptional({ example: '2026-12-25', description: 'Filtrar por fecha de visita.' })
  @IsOptional()
  @IsString()
  @Matches(DATE_KEY_PATTERN, { message: 'visitDate debe tener formato AAAA-MM-DD.' })
  visitDate?: string;

  @ApiPropertyOptional({ example: '2026-12-01', description: 'Fecha de visita desde (AAAA-MM-DD).' })
  @IsOptional()
  @IsString()
  @Matches(DATE_KEY_PATTERN, { message: 'fromDate debe tener formato AAAA-MM-DD.' })
  fromDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31', description: 'Fecha de visita hasta (AAAA-MM-DD).' })
  @IsOptional()
  @IsString()
  @Matches(DATE_KEY_PATTERN, { message: 'toDate debe tener formato AAAA-MM-DD.' })
  toDate?: string;

  @ApiPropertyOptional({ enum: VISITOR_SORT_FIELDS, default: 'createdAt' })
  @IsOptional()
  @IsIn(VISITOR_SORT_FIELDS)
  sortBy?: VisitorSortField = 'createdAt';
}
