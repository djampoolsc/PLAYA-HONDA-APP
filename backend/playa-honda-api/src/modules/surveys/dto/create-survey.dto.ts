import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsDateString, IsOptional, IsString, Length, MaxLength } from 'class-validator';

import type { SurveyQuestion } from '../../../database/app/entities/survey.entity.js';

export class CreateSurveyDto {
  @ApiProperty({ maxLength: 200 })
  @IsString()
  @Length(1, 200)
  title!: string;

  @ApiPropertyOptional({ maxLength: 5000 })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ApiProperty({ type: 'array', description: 'Preguntas con id, text, type y options.' })
  @IsArray()
  questions!: SurveyQuestion[];

  @ApiPropertyOptional({ example: '2026-12-31T23:59:59.000Z' })
  @IsOptional()
  @IsDateString()
  closesAt?: string;
}
