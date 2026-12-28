import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsObject, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateNotificationDto {
  @ApiProperty({ example: 4, description: 'Usuario destinatario.' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  userId!: number;

  @ApiProperty({ example: 'Nuevo comunicado', maxLength: 200 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @ApiProperty({ example: 'Ya está disponible el comunicado de la comunidad.', maxLength: 2000 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  body!: string;

  @ApiPropertyOptional({ example: 'GENERAL', maxLength: 60, description: 'Tipo de notificación.' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  type?: string;

  @ApiPropertyOptional({
    example: { screen: 'news', id: 12 },
    description: 'Datos adicionales para la app. Se envían como texto en el push.',
  })
  @IsOptional()
  @IsObject()
  data?: Record<string, unknown>;
}
