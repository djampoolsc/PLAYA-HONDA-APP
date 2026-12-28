import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import {
  IncidentPriority,
  IncidentStatus,
} from '../../../database/app/entities/enums.js';

export const INCIDENT_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'status',
  'priority',
  'occurredAt',
  'title',
] as const;
export type IncidentSortField = (typeof INCIDENT_SORT_FIELDS)[number];

export class IncidentsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: IncidentStatus, description: 'Filtrar por estado.' })
  @IsOptional()
  @IsEnum(IncidentStatus)
  status?: IncidentStatus;

  @ApiPropertyOptional({ enum: IncidentPriority, description: 'Filtrar por prioridad.' })
  @IsOptional()
  @IsEnum(IncidentPriority)
  priority?: IncidentPriority;

  @ApiPropertyOptional({ example: 'agua', description: 'Filtrar por tipo de incidencia.' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  type?: string;

  @ApiPropertyOptional({
    enum: INCIDENT_SORT_FIELDS,
    default: 'createdAt',
    description: 'Campo de orden controlado.',
  })
  @IsOptional()
  @IsIn(INCIDENT_SORT_FIELDS)
  sortBy?: IncidentSortField = 'createdAt';
}
