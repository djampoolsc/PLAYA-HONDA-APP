import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../common/decorators/permissions.decorator.js';
import { ResponseMessage } from '../../common/decorators/response-message.decorator.js';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
import { getRequestContext } from '../../common/utils/request-context.js';
import { CreateNewsDto } from './dto/create-news.dto.js';
import { NewsQueryDto } from './dto/news-query.dto.js';
import { UpdateNewsDto } from './dto/update-news.dto.js';
import { NewsService } from './news.service.js';

@ApiTags('News')
@ApiBearerAuth()
@Controller('news')
export class NewsController {
  constructor(private readonly newsService: NewsService) {}

  @Get()
  @RequirePermissions('news.read')
  @ResponseMessage('Noticias consultadas correctamente.')
  @ApiOperation({
    summary: 'Listar noticias y comunicados',
    description:
      'Los usuarios con news.manage ven todos los estados. Los demás solo ven noticias PUBLISHED. Filtros: category, status, featured, search. Orden: publishedAt, createdAt o title.',
  })
  list(@CurrentUser() actor: AuthenticatedUser, @Query() query: NewsQueryDto) {
    return this.newsService.list(actor, query);
  }

  @Post()
  @RequirePermissions('news.manage')
  @HttpCode(201)
  @ResponseMessage('Noticia creada correctamente.')
  @ApiOperation({
    summary: 'Crear una noticia',
    description:
      'Se crea como borrador por defecto. Admite estado inicial PUBLISHED, imagen principal (imageUrl) y contenido enriquecido. El autor es el usuario autenticado.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos o HTML no permitido.' })
  create(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreateNewsDto,
    @Req() request: Request,
  ) {
    return this.newsService.create(actor, dto, getRequestContext(request));
  }

  @Get(':id')
  @RequirePermissions('news.read')
  @ResponseMessage('Noticia consultada correctamente.')
  @ApiOperation({
    summary: 'Consultar una noticia por su identificador',
    description: 'Los borradores y noticias inactivas solo son visibles con news.manage.',
  })
  @ApiResponse({ status: 404, description: 'Noticia no encontrada.' })
  getById(@CurrentUser() actor: AuthenticatedUser, @Param('id', ParseIntPipe) id: number) {
    return this.newsService.getById(actor, id);
  }

  @Patch(':id')
  @RequirePermissions('news.manage')
  @ResponseMessage('Noticia actualizada correctamente.')
  @ApiOperation({
    summary: 'Editar, publicar o despublicar una noticia',
    description:
      'Permite editar campos, cambiar status entre DRAFT, PUBLISHED e INACTIVE, y marcar o quitar isFeatured. Al publicar se registra publishedAt; al volver a DRAFT se limpia.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos, HTML no permitido o sin cambios.' })
  @ApiResponse({ status: 404, description: 'Noticia no encontrada.' })
  update(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateNewsDto,
    @Req() request: Request,
  ) {
    return this.newsService.update(actor, id, dto, getRequestContext(request));
  }

  @Delete(':id')
  @RequirePermissions('news.manage')
  @ResponseMessage('Noticia desactivada correctamente.')
  @ApiOperation({
    summary: 'Desactivar una noticia (baja lógica)',
    description:
      'No elimina la fila físicamente. Cambia el estado a INACTIVE y conserva la noticia en el historial administrativo. La operación es idempotente.',
  })
  @ApiResponse({ status: 404, description: 'Noticia no encontrada.' })
  deactivate(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request,
  ) {
    return this.newsService.deactivate(actor, id, getRequestContext(request));
  }
}
