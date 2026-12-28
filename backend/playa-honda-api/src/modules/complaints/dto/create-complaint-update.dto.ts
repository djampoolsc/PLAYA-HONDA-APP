import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsString, Length, ValidateIf } from 'class-validator';

import { ComplaintStatus } from '../../../database/app/entities/enums.js';

export class CreateComplaintUpdateDto {
  @ApiProperty({ example: 'Se revisó la fuga y se programó la reparación.', maxLength: 2000 })
  @IsString()
  @Length(1, 2000)
  message!: string;

  @ApiPropertyOptional({
    enum: ComplaintStatus,
    description: 'Si se indica, actualiza el estado del reclamo junto con el seguimiento.',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(ComplaintStatus)
  status?: ComplaintStatus;
}
