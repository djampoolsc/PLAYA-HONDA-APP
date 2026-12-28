import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';

export const SERVICE_SORT_FIELDS = ['readingDate', 'propertyCode'] as const;
export type ServiceSortField = (typeof SERVICE_SORT_FIELDS)[number];

export class ServicesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: '103', description: 'Código de propiedad.' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  propertyCode?: string;

  @ApiPropertyOptional({ example: '2026-10', description: 'Periodo de lectura en formato AAAA-MM.' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, { message: 'El periodo debe tener formato AAAA-MM.' })
  period?: string;

  @ApiPropertyOptional({ enum: SERVICE_SORT_FIELDS, default: 'readingDate' })
  @IsOptional()
  @IsIn(SERVICE_SORT_FIELDS)
  sortBy?: ServiceSortField = 'readingDate';
}
