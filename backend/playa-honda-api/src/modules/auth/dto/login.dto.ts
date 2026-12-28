import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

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
}
