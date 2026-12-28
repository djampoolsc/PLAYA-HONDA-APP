import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, Length, MaxLength, ValidateIf } from 'class-validator';

export class UpdateRoleDto {
  @ApiPropertyOptional({ example: 'Supervisor', maxLength: 80 })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Length(2, 80)
  name?: string;

  @ApiPropertyOptional({ example: 'Rol de supervisión.', nullable: true, maxLength: 255 })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsString()
  @MaxLength(255)
  description?: string | null;
}
