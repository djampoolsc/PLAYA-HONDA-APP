import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import { SuggestionStatus } from '../../../database/app/entities/enums.js';

export const SUGGESTION_SORT_FIELDS = ['createdAt', 'updatedAt', 'status', 'subject'] as const;
export type SuggestionSortField = (typeof SUGGESTION_SORT_FIELDS)[number];

export class SuggestionsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: SuggestionStatus, description: 'Filtrar por estado.' })
  @IsOptional()
  @IsEnum(SuggestionStatus)
  status?: SuggestionStatus;

  @ApiPropertyOptional({ example: 'areas_comunes', description: 'Filtrar por categoría.' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  category?: string;

  @ApiPropertyOptional({
    enum: SUGGESTION_SORT_FIELDS,
    default: 'createdAt',
    description: 'Campo de orden controlado.',
  })
  @IsOptional()
  @IsIn(SUGGESTION_SORT_FIELDS)
  sortBy?: SuggestionSortField = 'createdAt';
}
