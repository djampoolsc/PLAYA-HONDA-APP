import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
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

export class CreateVisitorDto {
  @ApiPropertyOptional({
    example: 12,
    minimum: 1,
    description:
      'Vínculo de propiedad del usuario. Obligatorio para residentes con varias propiedades; los residentes con una sola pueden omitirlo.',
  })
  @ValidateIf((_, value) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  propertyLinkId?: number;

  @ApiPropertyOptional({
    example: '103',
    description: 'Código de propiedad relacionada. Alternativa a propertyLinkId.',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(50)
  propertyCode?: string;

  @ApiProperty({ example: 'Rosa Delgado Paredes', maxLength: 150 })
  @IsString()
  @Length(1, 150)
  fullName!: string;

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

  @ApiProperty({ example: '2026-12-25', description: 'Fecha de visita en formato AAAA-MM-DD.' })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'visitDate debe tener formato AAAA-MM-DD.' })
  visitDate!: string;

  @ApiPropertyOptional({
    example: '2026-12-25T15:00:00.000Z',
    description: 'Hora estimada de ingreso en formato ISO 8601.',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsISO8601()
  estimatedEntryAt?: string;

  @ApiPropertyOptional({
    example: '2026-12-25T17:00:00.000Z',
    description: 'Hora estimada de salida en formato ISO 8601.',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsISO8601()
  estimatedExitAt?: string;

  @ApiPropertyOptional({ example: 2, default: 1, minimum: 1, maximum: 50 })
  @ValidateIf((_, value) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  guestsCount?: number;

  @ApiPropertyOptional({ example: 'Visita familiar.', maxLength: 1000 })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(1000)
  observations?: string;
}
