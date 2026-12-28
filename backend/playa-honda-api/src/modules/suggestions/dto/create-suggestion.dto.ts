import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsString, Length, MaxLength, Min, ValidateIf } from 'class-validator';

export class CreateSuggestionDto {
  @ApiPropertyOptional({ example: 12, minimum: 1, description: 'Vínculo de propiedad relacionado.' })
  @ValidateIf((_, value) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  propertyLinkId?: number;

  @ApiPropertyOptional({ example: '103', description: 'Código de propiedad relacionado.' })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(50)
  propertyCode?: string;

  @ApiProperty({ example: 'areas_comunes', maxLength: 80 })
  @IsString()
  @Length(1, 80)
  category!: string;

  @ApiProperty({ example: 'Instalar más bancas en la zona de playa', maxLength: 200 })
  @IsString()
  @Length(1, 200)
  subject!: string;

  @ApiProperty({
    example: 'Sugiero instalar bancas y sombra en la zona de playa para las familias.',
    maxLength: 5000,
  })
  @IsString()
  @Length(1, 5000)
  description!: string;
}
