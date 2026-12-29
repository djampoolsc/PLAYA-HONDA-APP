import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsNumber,
  IsString,
  Length,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

export class CreatePaymentDto {
  @ApiProperty({ example: 'REC-2026-001', maxLength: 100 })
  @IsString()
  @Length(1, 100)
  receiptReference!: string;

  @ApiProperty({ example: 125.5, minimum: 0.01 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount!: number;

  @ApiProperty({ example: '2026-12-29T10:00:00.000Z' })
  @IsDateString()
  paidAt!: string;

  @ApiProperty({ example: 123, description: 'Archivo subido como comprobante.' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  proofUploadId!: number;

  @ApiPropertyOptional({ maxLength: 1000 })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
