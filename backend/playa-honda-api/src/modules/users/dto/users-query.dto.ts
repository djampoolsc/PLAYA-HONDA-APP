import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import { UserStatus } from '../../../database/app/entities/enums.js';

export class UsersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'RESIDENT', description: 'Filtrar por código de rol.' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  role?: string;

  @ApiPropertyOptional({ enum: UserStatus, description: 'Filtrar por estado.' })
  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus;
}
