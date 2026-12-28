import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'María', maxLength: 100 })
  @IsString()
  @Length(1, 100)
  firstName!: string;

  @ApiProperty({ example: 'Pérez Gómez', maxLength: 100 })
  @IsString()
  @Length(1, 100)
  lastName!: string;

  @ApiProperty({ example: '90000003', description: 'DNI o documento de identidad.' })
  @IsString()
  @Length(5, 20)
  dni!: string;

  @ApiProperty({ example: 'residente.demo@example.test', maxLength: 150 })
  @IsEmail()
  @MaxLength(150)
  email!: string;

  @ApiPropertyOptional({ example: '999888777', maxLength: 30 })
  @IsOptional()
  @IsString()
  @Length(6, 30)
  phone?: string;

  @ApiProperty({ example: 'DemoPass123!', minLength: 8, maxLength: 128 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/(?=.*[A-Za-z])(?=.*\d)/, {
    message: 'La contraseña debe incluir al menos una letra y un número.',
  })
  password!: string;

  @ApiPropertyOptional({
    example: 'A-01',
    description:
      'Código de propiedad de la intranet para solicitar el vínculo. Opcional; la cuenta siempre queda pendiente de aprobación.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  propertyCode?: string;

  @ApiPropertyOptional({ example: 'P-123456', description: 'Partida registral de la propiedad.' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  partida?: string;
}
