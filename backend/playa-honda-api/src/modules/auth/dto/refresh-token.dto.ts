import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class RefreshTokenDto {
  @ApiProperty({ description: 'Refresh token recibido al iniciar sesión o al renovar.' })
  @IsString()
  @MinLength(20)
  @MaxLength(200)
  refreshToken!: string;
}
