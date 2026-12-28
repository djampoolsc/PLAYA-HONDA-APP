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
import { ObservationsQueryDto } from './dto/observations-query.dto.js';
import { CreateObservationUpdateDto } from './dto/create-observation-update.dto.js';
import { CreateObservationDto } from './dto/create-observation.dto.js';
import { UpdateObservationDto } from './dto/update-observation.dto.js';
import { ObservationsService } from './observations.service.js';

@ApiTags('Observations')
@ApiBearerAuth()
@Controller('observations')
export class ObservationsController {
  constructor(private readonly observationsService: ObservationsService) {}

  @Post()
  @RequirePermissions('observations.create')
  @HttpCode(201)
  @ResponseMessage('Observación registrada correctamente.')
  @ApiOperation({
    summary: 'Registrar una observación',
    description:
      'La observación se crea en estado REGISTERED con el usuario autenticado. Permite indicar un vínculo de propiedad propio (VERIFIED) o, para gestión, cualquiera.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 403, description: 'Sin permiso o acceso a la propiedad.' })
  create(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreateObservationDto,
    @Req() request: Request,
  ) {
    return this.observationsService.create(actor, dto, getRequestContext(request));
  }

  @Get()
  @RequirePermissions('observations.read')
  @ResponseMessage('Observaciones consultadas correctamente.')
  @ApiOperation({
    summary: 'Listar observaciones e historial',
    description:
      'Quien tiene observations.manage ve todas las observaciones. Los demás usuarios solo ven su historial propio. Filtros: status, category y search.',
  })
  list(@CurrentUser() actor: AuthenticatedUser, @Query() query: ObservationsQueryDto) {
    return this.observationsService.list(actor, query);
  }

  @Get(':id')
  @RequirePermissions('observations.read')
  @ResponseMessage('Observación consultada correctamente.')
  @ApiOperation({
    summary: 'Consultar el detalle de una observación',
    description:
      'Incluye seguimiento (updates) y evidencias (attachments). Una observación ajena devuelve 404 para usuarios sin observations.manage.',
  })
  @ApiResponse({ status: 404, description: 'Observación no encontrada.' })
  getById(@CurrentUser() actor: AuthenticatedUser, @Param('id', ParseIntPipe) id: number) {
    return this.observationsService.getById(actor, id);
  }

  @Patch(':id')
  @RequirePermissions('observations.manage')
  @ResponseMessage('Observación actualizada correctamente.')
  @ApiOperation({
    summary: 'Actualizar el estado de una observación',
    description: 'Solo gestión.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos o sin cambios.' })
  @ApiResponse({ status: 404, description: 'Observación no encontrada.' })
  update(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateObservationDto,
    @Req() request: Request,
  ) {
    return this.observationsService.update(actor, id, dto, getRequestContext(request));
  }

  @Post(':id/updates')
  @RequirePermissions('observations.manage')
  @HttpCode(201)
  @ResponseMessage('Seguimiento registrado correctamente.')
  @ApiOperation({
    summary: 'Registrar un seguimiento de la observación',
    description:
      'Solo gestión. Añade una entrada al historial y, si se indica status, actualiza el estado.',
  })
  @ApiResponse({ status: 404, description: 'Observación no encontrada.' })
  addUpdate(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateObservationUpdateDto,
    @Req() request: Request,
  ) {
    return this.observationsService.addUpdate(actor, id, dto, getRequestContext(request));
  }

  @Post(':id/attachments')
  @RequirePermissions('observations.read')
  @HttpCode(201)
  @ResponseMessage('Evidencia adjuntada correctamente.')
  @ApiOperation({
    summary: 'Adjuntar una evidencia a la observación',
    description:
      'Asocia un archivo existente de la tabla uploads. El usuario debe ser el propietario de la observación (con observations.create) o tener observations.manage; el archivo debe pertenecer al usuario autenticado. No se permiten evidencias en observaciones CLOSED.',
  })
  @ApiResponse({ status: 403, description: 'Sin permiso o archivo de otro usuario.' })
  @ApiResponse({ status: 404, description: 'Observación o archivo no encontrado.' })
  @ApiResponse({ status: 409, description: 'El archivo ya está adjunto.' })
  attachEvidence(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AttachFileDto,
    @Req() request: Request,
  ) {
    return this.observationsService.attachEvidence(
      actor,
      id,
      dto.fileId,
      getRequestContext(request),
    );
  }
}
