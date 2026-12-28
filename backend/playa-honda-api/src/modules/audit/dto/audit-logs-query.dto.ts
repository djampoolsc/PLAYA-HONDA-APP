import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsISO8601, IsOptional, IsString, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';

export const AUDIT_SORT_FIELDS = ['createdAt', 'id'] as const;
export type AuditSortField = (typeof AUDIT_SORT_FIELDS)[number];

export class AuditLogsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'notifications', description: 'Filtrar por módulo.' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  module?: string;

  @ApiPropertyOptional({ example: 'NOTIFICATION_SENT', description: 'Filtrar por acción.' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  action?: string;

  @ApiPropertyOptional({ example: 4, description: 'Filtrar por usuario que realizó la acción.' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  userId?: number;

  @ApiPropertyOptional({ example: 'Notification', description: 'Filtrar por tipo de entidad.' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  entityType?: string;

  @ApiPropertyOptional({ example: 12, description: 'Filtrar por id de la entidad.' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  entityId?: number;

  @ApiPropertyOptional({ description: 'Fecha inicial en formato ISO 8601.' })
  @IsOptional()
  @IsISO8601()
  from?: string;

  @ApiPropertyOptional({ description: 'Fecha final en formato ISO 8601.' })
  @IsOptional()
  @IsISO8601()
  to?: string;

  @ApiPropertyOptional({
    enum: AUDIT_SORT_FIELDS,
    default: 'createdAt',
    description: 'Campo de orden controlado.',
  })
  @IsOptional()
  @IsIn(AUDIT_SORT_FIELDS)
  sortBy?: AuditSortField = 'createdAt';
}
