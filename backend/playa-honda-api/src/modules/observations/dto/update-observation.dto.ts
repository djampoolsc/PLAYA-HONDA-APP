import { ApiPropertyOptional } from '@nestjs/swagger';
import { ValidateIf } from 'class-validator';
import { IsEnum } from 'class-validator';

import { ObservationStatus } from '../../../database/app/entities/enums.js';

export class UpdateObservationDto {
  @ApiPropertyOptional({
    enum: ObservationStatus,
    description: 'Nuevo estado de la observación.',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(ObservationStatus)
  status?: ObservationStatus;
}
