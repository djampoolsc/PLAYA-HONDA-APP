import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import { PropertyLinkStatus } from '../../../database/app/entities/enums.js';

export class PropertyLinksQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: PropertyLinkStatus, description: 'Filtrar por estado del vínculo.' })
  @IsOptional()
  @IsEnum(PropertyLinkStatus)
  status?: PropertyLinkStatus;

  @ApiPropertyOptional({ example: 3, minimum: 1, description: 'Filtrar por usuario.' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  userId?: number;

  @ApiPropertyOptional({ example: '103', description: 'Filtrar por código de propiedad.' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  propertyCode?: string;
}
