import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class UpdateUserRoleDto {
  @ApiProperty({ example: 'STAFF', description: 'Código del rol configurado.' })
  @IsString()
  @Length(3, 30)
  roleCode!: string;
}
