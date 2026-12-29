import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateServiceReadingDto {
  @ApiProperty({ example: '145', description: 'Código de propiedad leído del QR o ingresado manualmente.' })
  @IsString()
  @Length(1, 50)
  propertyCode!: string;

  @ApiPropertyOptional({ example: '2026-12-28', description: 'Fecha de la lectura (AAAA-MM-DD). Por defecto, hoy.' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'readingDate debe tener formato AAAA-MM-DD.' })
  readingDate?: string;

  @ApiPropertyOptional({ example: 1280.5, description: 'Lectura actual del medidor de luz (kWh).' })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999_999_999)
  electricityReading?: number;

  @ApiPropertyOptional({ example: 342.75, description: 'Lectura actual del medidor de agua (m³).' })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999_999_999)
  waterReading?: number;

  @ApiPropertyOptional({ example: 'Medidor de agua con tapa trabada.', maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
