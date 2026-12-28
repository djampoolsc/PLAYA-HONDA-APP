import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayUnique,
  IsArray,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';

export class CreateRoleDto {
  @ApiProperty({ example: 'SUPERVISOR', description: 'Código único en mayúsculas.' })
  @IsString()
  @Matches(/^[A-Z][A-Z0-9_]{2,29}$/, {
    message:
      'El código debe empezar con una letra mayúscula y usar solo mayúsculas, números y guion bajo (3 a 30 caracteres).',
  })
  code!: string;

  @ApiProperty({ example: 'Supervisor', maxLength: 80 })
  @IsString()
  @Length(2, 80)
  name!: string;

  @ApiPropertyOptional({ example: 'Rol de supervisión de la comunidad.', maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;

  @ApiPropertyOptional({ type: [String], example: ['news.read', 'uploads.create'] })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  @MaxLength(80, { each: true })
  permissionCodes?: string[];
}
