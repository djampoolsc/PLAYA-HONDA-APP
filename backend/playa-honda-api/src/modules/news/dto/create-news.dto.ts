import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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

export class CreateNewsDto {
  @ApiProperty({ example: 'Mantenimiento de la piscina principal', maxLength: 200 })
  @IsString()
  @Length(1, 200)
  title!: string;

  @ApiProperty({
    example: 'La piscina principal estará fuera de servicio el sábado 26 de diciembre.',
    maxLength: 500,
  })
  @IsString()
  @Length(1, 500)
  summary!: string;

  @ApiProperty({
    example: '<p>La administración informa que la piscina estará <strong>fuera de servicio</strong>.</p>',
    maxLength: 20000,
    description: 'Contenido enriquecido en HTML seguro. No se permiten scripts ni atributos de evento.',
  })
  @IsString()
  @Length(1, 20_000)
  content!: string;

  @ApiPropertyOptional({
    example: 'https://cdn.playahonda.test/noticias/piscina.jpg',
    nullable: true,
    maxLength: 500,
    description: 'URL http/https de la imagen principal o ruta local que empiece con /.',
  })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsString()
  @MaxLength(500)
  imageUrl?: string | null;

  @ApiProperty({ enum: NewsCategory, example: NewsCategory.MANTENIMIENTO })
  @IsEnum(NewsCategory)
  category!: NewsCategory;

  @ApiPropertyOptional({
    enum: [NewsStatus.DRAFT, NewsStatus.PUBLISHED],
    default: NewsStatus.DRAFT,
    description: 'Estado inicial. Por defecto la noticia se crea como borrador.',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsIn([NewsStatus.DRAFT, NewsStatus.PUBLISHED])
  status?: NewsStatus.DRAFT | NewsStatus.PUBLISHED;

  @ApiPropertyOptional({ example: false, default: false, description: 'Marcar como noticia destacada.' })
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  isFeatured?: boolean;
}
