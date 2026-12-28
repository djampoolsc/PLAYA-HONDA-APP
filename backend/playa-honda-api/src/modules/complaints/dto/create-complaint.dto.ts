import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsString, Length, MaxLength, Min, ValidateIf } from 'class-validator';

export class CreateComplaintDto {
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

  @ApiProperty({ example: 'mantenimiento', maxLength: 80 })
  @IsString()
  @Length(1, 80)
  category!: string;

  @ApiProperty({ example: 'Fuga de agua en pasillo', maxLength: 200 })
  @IsString()
  @Length(1, 200)
  subject!: string;

  @ApiProperty({ example: 'Se observa una fuga de agua en el pasillo del bloque A.', maxLength: 5000 })
  @IsString()
  @Length(1, 5000)
  description!: string;
}
