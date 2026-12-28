import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Min,
  ValidateIf,
} from 'class-validator';

import { ComplaintStatus } from '../../../database/app/entities/enums.js';

export class UpdateComplaintDto {
  @ApiPropertyOptional({ enum: ComplaintStatus })
  @IsOptional()
  @IsEnum(ComplaintStatus)
  status?: ComplaintStatus;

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
    example: 'La fuga será reparada el viernes.',
    nullable: true,
    maxLength: 5000,
    description: 'Respuesta administrativa. Usa null para limpiar la respuesta.',
  })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsString()
  @Length(1, 5000)
  adminResponse?: string | null;
}
