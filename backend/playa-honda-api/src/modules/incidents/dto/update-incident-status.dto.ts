import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsString,
  Length,
  Min,
  ValidateIf,
} from 'class-validator';

import { IncidentStatus } from '../../../database/app/entities/enums.js';

export class UpdateIncidentStatusDto {
  @ApiProperty({ enum: IncidentStatus })
  @IsEnum(IncidentStatus)
  status!: IncidentStatus;

  @ApiPropertyOptional({
    example: 4,
    nullable: true,
    minimum: 1,
    description: 'Usuario responsable. Usa null para quitar la asignación.',
  })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  assignedToUserId?: number | null;

  @ApiPropertyOptional({
    example: 'Cuadrilla asignada para revisar la fuga.',
    maxLength: 2000,
    description: 'Mensaje de seguimiento. Si se omite, se registra un texto automático.',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Length(1, 2000)
  message?: string;
}
