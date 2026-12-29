import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

import { CommonArea } from '../../../database/app/entities/enums.js';

export class CreateReservationDto {
  @ApiProperty({ enum: CommonArea })
  @IsEnum(CommonArea)
  areaCode!: CommonArea;

  @ApiProperty({ example: '2026-12-30T15:00:00.000Z' })
  @IsDateString()
  startAt!: string;

  @ApiProperty({ example: '2026-12-30T18:00:00.000Z' })
  @IsDateString()
  endAt!: string;

  @ApiPropertyOptional({ example: 8, minimum: 1, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  guestsCount?: number;

  @ApiPropertyOptional({ maxLength: 1000 })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(1000)
  notes?: string;

  @ApiPropertyOptional({ example: 'PH-128' })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(50)
  propertyCode?: string;
}
