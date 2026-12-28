import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

import { DevicePlatform } from '../../../database/app/entities/enums.js';

export class RegisterDeviceDto {
  @ApiProperty({ enum: DevicePlatform, description: 'Sistema operativo del dispositivo.' })
  @IsEnum(DevicePlatform)
  platform!: DevicePlatform;

  @ApiPropertyOptional({
    description: 'Token de Firebase Cloud Messaging del dispositivo. No se devuelve en las respuestas.',
    maxLength: 255,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  fcmToken?: string;

  @ApiPropertyOptional({ example: 'Pixel 8 de Juan', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  deviceName?: string;

  @ApiPropertyOptional({ example: '1.0.0', maxLength: 30 })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  appVersion?: string;
}
