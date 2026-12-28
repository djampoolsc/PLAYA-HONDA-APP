import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsISO8601,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

import { VisitorStatus } from '../../../database/app/entities/enums.js';

export class UpdateVisitorDto {
  @ApiPropertyOptional({ example: 'Rosa Delgado Paredes', maxLength: 150 })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Length(1, 150)
  fullName?: string;

  @ApiPropertyOptional({ example: 'DNI', maxLength: 20 })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(20)
  documentType?: string;

  @ApiPropertyOptional({ example: '41258736', maxLength: 30 })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(30)
  documentNumber?: string;

  @ApiPropertyOptional({ example: '2026-12-26', description: 'Fecha de visita AAAA-MM-DD.' })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'visitDate debe tener formato AAAA-MM-DD.' })
  visitDate?: string;

  @ApiPropertyOptional({ example: '2026-12-26T15:00:00.000Z' })
  @ValidateIf((_, value) => value !== undefined)
  @IsISO8601()
  estimatedEntryAt?: string;

  @ApiPropertyOptional({ example: '2026-12-26T17:00:00.000Z' })
  @ValidateIf((_, value) => value !== undefined)
  @IsISO8601()
  estimatedExitAt?: string;

  @ApiPropertyOptional({ example: 3, minimum: 1, maximum: 50 })
  @ValidateIf((_, value) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  guestsCount?: number;

  @ApiPropertyOptional({ example: 'Visita actualizada.', maxLength: 1000 })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(1000)
  observations?: string;

  @ApiPropertyOptional({
    enum: [VisitorStatus.AUTHORIZED, VisitorStatus.REJECTED],
    description:
      'Solo administración, seguridad o personal (visitors.manage). Autoriza o rechaza un invitado PENDING.',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsIn([VisitorStatus.AUTHORIZED, VisitorStatus.REJECTED])
  status?: VisitorStatus.AUTHORIZED | VisitorStatus.REJECTED;
}
