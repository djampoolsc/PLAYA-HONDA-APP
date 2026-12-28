import { ApiProperty } from '@nestjs/swagger';
import { ArrayUnique, IsArray, IsString, MaxLength } from 'class-validator';

export class SetRolePermissionsDto {
  @ApiProperty({
    type: [String],
    example: ['news.read', 'uploads.create'],
    description: 'Lista completa de códigos de permiso del rol. Reemplaza la anterior.',
  })
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  @MaxLength(80, { each: true })
  permissionCodes!: string[];
}
