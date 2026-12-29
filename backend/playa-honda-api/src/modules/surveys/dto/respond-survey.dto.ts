import { ApiProperty } from '@nestjs/swagger';
import { IsObject } from 'class-validator';

export class RespondSurveyDto {
  @ApiProperty({ example: { q1: 'Sí', q2: ['Piscina', 'Tenis'] } })
  @IsObject()
  answers!: Record<string, string | string[]>;
}
