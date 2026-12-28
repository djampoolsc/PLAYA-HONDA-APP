import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsString, Length, ValidateIf } from 'class-validator';

import { IncidentStatus } from '../../../database/app/entities/enums.js';

export class CreateIncidentUpdateDto {
  @ApiProperty({ example: 'Se revisó la tubería y se programó la reparación.', maxLength: 2000 })
  @IsString()
  @Length(1, 2000)
  message!: string;

  @ApiPropertyOptional({
    enum: IncidentStatus,
    description: 'Si se indica, actualiza el estado de la incidencia junto con el seguimiento.',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(IncidentStatus)
  status?: IncidentStatus;
}
