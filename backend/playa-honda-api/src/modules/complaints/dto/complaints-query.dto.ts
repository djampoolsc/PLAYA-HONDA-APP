import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import { ComplaintStatus } from '../../../database/app/entities/enums.js';

export const COMPLAINT_SORT_FIELDS = ['createdAt', 'updatedAt', 'status', 'subject'] as const;
export type ComplaintSortField = (typeof COMPLAINT_SORT_FIELDS)[number];

export class ComplaintsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ComplaintStatus, description: 'Filtrar por estado.' })
  @IsOptional()
  @IsEnum(ComplaintStatus)
  status?: ComplaintStatus;

  @ApiPropertyOptional({ example: 'mantenimiento', description: 'Filtrar por categoría.' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  category?: string;

  @ApiPropertyOptional({
    enum: COMPLAINT_SORT_FIELDS,
    default: 'createdAt',
    description: 'Campo de orden controlado.',
  })
  @IsOptional()
  @IsIn(COMPLAINT_SORT_FIELDS)
  sortBy?: ComplaintSortField = 'createdAt';
}
