import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';

export const NOTIFICATION_SORT_FIELDS = ['createdAt', 'readAt', 'title'] as const;
export type NotificationSortField = (typeof NOTIFICATION_SORT_FIELDS)[number];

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

export class NotificationsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filtrar por leídas (true) o no leídas (false).' })
  @IsOptional()
  @Transform(toOptionalBoolean)
  @IsBoolean()
  isRead?: boolean;

  @ApiPropertyOptional({ example: 'GENERAL', description: 'Filtrar por tipo de notificación.' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  type?: string;

  @ApiPropertyOptional({
    enum: NOTIFICATION_SORT_FIELDS,
    default: 'createdAt',
    description: 'Campo de orden controlado.',
  })
  @IsOptional()
  @IsIn(NOTIFICATION_SORT_FIELDS)
  sortBy?: NotificationSortField = 'createdAt';
}
