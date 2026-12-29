import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'admin@playahonda.test', description: 'Correo electrónico o DNI.' })
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  identifier!: string;

  @ApiProperty({ example: 'DemoPass123!', minLength: 8, maxLength: 128 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @ApiProperty({ example: '123456', description: 'Código TOTP cuando MFA está activo.', required: false })
  @IsOptional()
  @IsString()
  @MinLength(6)
  @MaxLength(12)
  otp?: string;
}
