import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Length, Max, MaxLength, Min } from 'class-validator';

export class CreateOriginalPropertyDto {
  @ApiProperty({ example: '179', maxLength: 10 })
  @IsString()
  @Length(1, 10)
  codigo!: string;

  @ApiPropertyOptional({ example: 240, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  ownerId?: number;

  @ApiPropertyOptional({ example: '45471886', maxLength: 20 })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  ownerDocument?: string;

  @ApiPropertyOptional({ example: 'AGUILAR FLORES, CARLOS ENRIQUE', maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  ownerName?: string;

  @ApiPropertyOptional({ example: 'propietario@example.com', maxLength: 50 })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  ownerEmail?: string;

  @ApiPropertyOptional({ example: '999888777', maxLength: 20 })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  ownerPhone?: string;

  @ApiPropertyOptional({ example: 'activo', enum: ['activo', 'inactivo', 'eliminado'] })
  @IsOptional()
  @IsString()
  @IsIn(['activo', 'inactivo', 'eliminado'])
  ownerStatus?: 'activo' | 'inactivo' | 'eliminado';

  @ApiPropertyOptional({ example: 'A', maxLength: 2 })
  @IsOptional()
  @IsString()
  @MaxLength(2)
  manzana?: string;

  @ApiPropertyOptional({ example: 1, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  lote?: number;

  @ApiPropertyOptional({ example: 101, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  departamento?: number;

  @ApiPropertyOptional({ example: '21092197', maxLength: 10 })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  partida?: string;

  @ApiPropertyOptional({ example: 100, minimum: 0, maximum: 2147483647 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(2147483647)
  cuotaSoles?: number;

  @ApiPropertyOptional({ example: 50, minimum: 0, maximum: 2147483647 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(2147483647)
  cuotaInternet?: number;
}
