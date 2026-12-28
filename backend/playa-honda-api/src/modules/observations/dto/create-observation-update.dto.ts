import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ValidateIf, IsEnum, IsString, Length } from 'class-validator';

import { ObservationStatus } from '../../../database/app/entities/enums.js';

export class CreateObservationUpdateDto {
  @ApiProperty({ example: 'Se reemplazó la luminaria.', maxLength: 2000 })
  @IsString()
  @Length(1, 2000)
  message!: string;

  @ApiPropertyOptional({
    enum: ObservationStatus,
    description: 'Si se indica, actualiza el estado de la observación junto con el seguimiento.',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(ObservationStatus)
  status?: ObservationStatus;
}
