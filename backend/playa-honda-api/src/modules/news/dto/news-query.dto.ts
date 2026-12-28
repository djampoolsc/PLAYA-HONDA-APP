import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsIn, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import { NewsCategory, NewsStatus } from '../../../database/app/entities/enums.js';

export const NEWS_SORT_FIELDS = ['publishedAt', 'createdAt', 'title'] as const;
export type NewsSortField = (typeof NEWS_SORT_FIELDS)[number];

function toOptionalBoolean({ value }: { value: unknown }): unknown {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (value === true || value === 'true' || value === '1') {
    return true;
  }
  if (value === false || value === 'false' || value === '0') {
    return false;
  }
  return value;
}

export class NewsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: NewsCategory, description: 'Filtrar por categoría.' })
  @IsOptional()
  @IsEnum(NewsCategory)
  category?: NewsCategory;

  @ApiPropertyOptional({
    enum: NewsStatus,
    description:
      'Filtrar por estado. Solo usuarios con news.manage pueden consultar borradores o inactivas.',
  })
  @IsOptional()
  @IsEnum(NewsStatus)
  status?: NewsStatus;

  @ApiPropertyOptional({
    example: true,
    description: 'true para consultar solo noticias destacadas; false para las no destacadas.',
  })
  @IsOptional()
  @Transform(toOptionalBoolean)
  @IsBoolean()
  featured?: boolean;

  @ApiPropertyOptional({
    enum: NEWS_SORT_FIELDS,
    default: 'publishedAt',
    description: 'Campo de orden controlado.',
  })
  @IsOptional()
  @IsIn(NEWS_SORT_FIELDS)
  sortBy?: NewsSortField = 'publishedAt';
}
