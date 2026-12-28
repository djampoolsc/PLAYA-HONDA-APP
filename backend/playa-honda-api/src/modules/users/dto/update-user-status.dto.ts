import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

import { UserStatus } from '../../../database/app/entities/enums.js';

export class UpdateUserStatusDto {
  @ApiProperty({
    enum: [UserStatus.ACTIVE, UserStatus.SUSPENDED, UserStatus.REJECTED],
    example: UserStatus.ACTIVE,
  })
  @IsIn([UserStatus.ACTIVE, UserStatus.SUSPENDED, UserStatus.REJECTED])
  status!: UserStatus.ACTIVE | UserStatus.SUSPENDED | UserStatus.REJECTED;
}
