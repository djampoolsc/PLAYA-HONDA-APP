import {
  Body,
  Controller,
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
import { AttachFileDto } from '../cases/dto/attach-file.dto.js';
import { CreateSuggestionDto } from './dto/create-suggestion.dto.js';
import { SuggestionsQueryDto } from './dto/suggestions-query.dto.js';
import { UpdateSuggestionDto } from './dto/update-suggestion.dto.js';
import { SuggestionsService } from './suggestions.service.js';

@ApiTags('Suggestions')
@ApiBearerAuth()
@Controller('suggestions')
export class SuggestionsController {
  constructor(private readonly suggestionsService: SuggestionsService) {}

  @Post()
  @RequirePermissions('suggestions.create')
  @HttpCode(201)
  @ResponseMessage('Recomendación registrada correctamente.')
  @ApiOperation({
    summary: 'Registrar una recomendación',
    description:
      'La recomendación se crea en estado REGISTERED con el usuario autenticado. Permite indicar un vínculo de propiedad propio (VERIFIED) o, para gestión, cualquiera.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 403, description: 'Sin permiso o acceso a la propiedad.' })
  create(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreateSuggestionDto,
    @Req() request: Request,
  ) {
    return this.suggestionsService.create(actor, dto, getRequestContext(request));
  }

  @Get()
  @RequirePermissions('suggestions.read')
  @ResponseMessage('Recomendaciones consultadas correctamente.')
  @ApiOperation({
    summary: 'Listar recomendaciones e historial',
    description:
      'Quien tiene suggestions.manage ve todas las recomendaciones. Los demás usuarios solo ven sus recomendaciones propias. Filtros: status, category y search.',
  })
  list(@CurrentUser() actor: AuthenticatedUser, @Query() query: SuggestionsQueryDto) {
    return this.suggestionsService.list(actor, query);
  }

  @Get(':id')
  @RequirePermissions('suggestions.read')
  @ResponseMessage('Recomendación consultada correctamente.')
  @ApiOperation({
    summary: 'Consultar el detalle de una recomendación',
    description:
      'Incluye evidencias (attachments). Una recomendación ajena devuelve 404 para usuarios sin suggestions.manage.',
  })
  @ApiResponse({ status: 404, description: 'Recomendación no encontrada.' })
  getById(@CurrentUser() actor: AuthenticatedUser, @Param('id', ParseIntPipe) id: number) {
    return this.suggestionsService.getById(actor, id);
  }

  @Patch(':id')
  @RequirePermissions('suggestions.manage')
  @ResponseMessage('Recomendación actualizada correctamente.')
  @ApiOperation({
    summary: 'Actualizar estado o respuesta administrativa',
    description:
      'Solo gestión. Al registrar adminResponse se guarda respondedByUserId y respondedAt; si no se indica status y la recomendación está REGISTERED o UNDER_REVIEW, pasa a RESPONDED.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos o sin cambios.' })
  @ApiResponse({ status: 404, description: 'Recomendación no encontrada.' })
  update(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSuggestionDto,
    @Req() request: Request,
  ) {
    return this.suggestionsService.update(actor, id, dto, getRequestContext(request));
  }

  @Post(':id/attachments')
  @RequirePermissions('suggestions.read')
  @HttpCode(201)
  @ResponseMessage('Evidencia adjuntada correctamente.')
  @ApiOperation({
    summary: 'Adjuntar una evidencia a la recomendación',
    description:
      'Asocia un archivo existente de la tabla uploads. El usuario debe ser el propietario de la recomendación (con suggestions.create) o tener suggestions.manage; el archivo debe pertenecer al usuario autenticado. No se permiten evidencias en recomendaciones CLOSED.',
  })
  @ApiResponse({ status: 403, description: 'Sin permiso o archivo de otro usuario.' })
  @ApiResponse({ status: 404, description: 'Recomendación o archivo no encontrado.' })
  @ApiResponse({ status: 409, description: 'El archivo ya está adjunto.' })
  attachEvidence(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AttachFileDto,
    @Req() request: Request,
  ) {
    return this.suggestionsService.attachEvidence(
      actor,
      id,
      dto.fileId,
      getRequestContext(request),
    );
  }
}
