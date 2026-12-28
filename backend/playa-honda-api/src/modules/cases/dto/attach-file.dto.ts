import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class AttachFileDto {
  @ApiProperty({
    example: 15,
    minimum: 1,
    description:
      'Identificador de un archivo propio subido con POST /uploads.',
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  fileId!: number;
}
