import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaymentStatus } from '../../../database/app/entities/enums.js';

export class VerifyPaymentDto {
  @ApiProperty({ enum: [PaymentStatus.VERIFIED, PaymentStatus.REJECTED] })
  @IsEnum(PaymentStatus)
  status!: PaymentStatus.VERIFIED | PaymentStatus.REJECTED;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
