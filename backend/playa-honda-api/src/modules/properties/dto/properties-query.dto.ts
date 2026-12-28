import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';

export const PROPERTY_SORT_FIELDS = ['code', 'block', 'ownerName', 'ownerDocument'] as const;
export type PropertySortField = (typeof PROPERTY_SORT_FIELDS)[number];

export class PropertiesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'C2', description: 'Filtrar por manzana.' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  block?: string;

  @ApiPropertyOptional({ example: '43360790', description: 'Filtrar por documento del propietario.' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  ownerDocument?: string;

  @ApiPropertyOptional({ example: 171, minimum: 1, description: 'Filtrar por id de propietario.' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  ownerId?: number;

  @ApiPropertyOptional({ example: '103', description: 'Filtrar por código de propiedad.' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  propertyCode?: string;

  @ApiPropertyOptional({ enum: PROPERTY_SORT_FIELDS, default: 'code' })
  @IsOptional()
  @IsIn(PROPERTY_SORT_FIELDS)
  sortBy?: PropertySortField = 'code';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'asc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  order: 'asc' | 'desc' = 'asc';
}
