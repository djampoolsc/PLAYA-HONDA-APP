import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsString,
  Length,
  ValidateIf,
} from 'class-validator';

import { SuggestionStatus } from '../../../database/app/entities/enums.js';

export class UpdateSuggestionDto {
  @ApiPropertyOptional({ enum: SuggestionStatus })
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(SuggestionStatus)
  status?: SuggestionStatus;

  @ApiPropertyOptional({
    example: 'La administración evaluará la propuesta en la próxima reunión.',
    nullable: true,
    maxLength: 5000,
    description:
      'Respuesta administrativa. Usa null para limpiar la respuesta. Si se responde sin indicar status, pasa a RESPONDED.',
  })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsString()
  @Length(1, 5000)
  adminResponse?: string | null;
}
