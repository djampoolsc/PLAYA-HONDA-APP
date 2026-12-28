import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, MaxLength } from 'class-validator';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'residente.demo@example.test' })
  @IsEmail()
  @MaxLength(150)
  email!: string;
}
