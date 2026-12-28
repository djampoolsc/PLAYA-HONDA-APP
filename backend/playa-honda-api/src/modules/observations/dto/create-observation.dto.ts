import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsString, Length, MaxLength, Min, ValidateIf } from 'class-validator';

export class CreateObservationDto {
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

  @ApiProperty({ example: 'areas_comunes', maxLength: 80 })
  @IsString()
  @Length(1, 80)
  category!: string;

  @ApiProperty({ example: 'Luminaria apagada en la zona de parrillas.', maxLength: 5000 })
  @IsString()
  @Length(1, 5000)
  description!: string;

  @ApiPropertyOptional({ example: 'Zona de parrillas', maxLength: 255 })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(255)
  location?: string;
}
