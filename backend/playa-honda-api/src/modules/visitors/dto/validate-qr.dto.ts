import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class ValidateQrDto {
  @ApiProperty({
    example: 'PH-VIS-ABCDEFGHJKLM',
    description: 'Código de autorización leído del QR o ingresado en portería.',
  })
  @IsString()
  @Length(6, 80)
  code!: string;
}
