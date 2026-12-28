import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsString,
  Length,
  MaxLength,
  ValidateIf,
} from 'class-validator';

import { NewsCategory, NewsStatus } from '../../../database/app/entities/enums.js';

export class UpdateNewsDto {
  @ApiPropertyOptional({ example: 'Mantenimiento de la piscina principal', maxLength: 200 })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Length(1, 200)
  title?: string;

  @ApiPropertyOptional({ example: 'Resumen actualizado de la noticia.', maxLength: 500 })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Length(1, 500)
  summary?: string;

  @ApiPropertyOptional({
    example: '<p>Contenido actualizado.</p>',
    maxLength: 20000,
    description: 'Contenido enriquecido en HTML seguro.',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Length(1, 20_000)
  content?: string;

  @ApiPropertyOptional({
    example: 'https://cdn.playahonda.test/noticias/piscina.jpg',
    nullable: true,
    maxLength: 500,
    description: 'Usa null para quitar la imagen principal.',
  })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsString()
  @MaxLength(500)
  imageUrl?: string | null;

  @ApiPropertyOptional({ enum: NewsCategory })
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(NewsCategory)
  category?: NewsCategory;

  @ApiPropertyOptional({
    enum: NewsStatus,
    description:
      'DRAFT (borrador), PUBLISHED (publicar) o INACTIVE (despublicar). Al publicar se registra la fecha de publicación.',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsIn([NewsStatus.DRAFT, NewsStatus.PUBLISHED, NewsStatus.INACTIVE])
  status?: NewsStatus;

  @ApiPropertyOptional({ example: true, description: 'Marcar o quitar de noticias destacadas.' })
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  isFeatured?: boolean;
}
