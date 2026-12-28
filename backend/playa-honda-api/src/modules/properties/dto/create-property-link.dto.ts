import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreatePropertyLinkDto {
  @ApiProperty({ example: 3, minimum: 1, description: 'Usuario de la aplicación que será vinculado.' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  userId!: number;

  @ApiPropertyOptional({ example: '103', description: 'Código de propiedad de la intranet.' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  propertyCode?: string;

  @ApiPropertyOptional({ example: '21092154', description: 'Partida registral de la propiedad.' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  partida?: string;
}
