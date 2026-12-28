import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsString,
  Length,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

import { IncidentPriority } from '../../../database/app/entities/enums.js';

export class CreateIncidentDto {
  @ApiPropertyOptional({ example: 12, minimum: 1, description: 'Vínculo de propiedad relacionado.' })
  @ValidateIf((_, value) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  propertyLinkId?: number;

  @ApiPropertyOptional({ example: '103', description: 'Código de propiedad relacionada.' })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(50)
  propertyCode?: string;

  @ApiProperty({ example: 'agua', maxLength: 80 })
  @IsString()
  @Length(1, 80)
  type!: string;

  @ApiProperty({ example: 'Fuga de agua en pasillo', maxLength: 200 })
  @IsString()
  @Length(1, 200)
  title!: string;

  @ApiProperty({ example: 'Se observa una fuga de agua en el pasillo del bloque A.', maxLength: 5000 })
  @IsString()
  @Length(1, 5000)
  description!: string;

  @ApiPropertyOptional({ example: 'Bloque A, pasillo del primer piso', maxLength: 255 })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsString()
  @MaxLength(255)
  location?: string | null;

  @ApiProperty({
    example: '2026-12-20T10:00:00.000Z',
    description: 'Fecha y hora en que ocurrió la incidencia (ISO 8601, no puede ser futura).',
  })
  @IsDateString()
  occurredAt!: string;

  @ApiPropertyOptional({ enum: IncidentPriority, default: IncidentPriority.MEDIUM })
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(IncidentPriority)
  priority?: IncidentPriority;
}
