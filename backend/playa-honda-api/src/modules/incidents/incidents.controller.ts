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
import { CreateIncidentUpdateDto } from './dto/create-incident-update.dto.js';
import { CreateIncidentDto } from './dto/create-incident.dto.js';
import { IncidentsQueryDto } from './dto/incidents-query.dto.js';
import { UpdateIncidentStatusDto } from './dto/update-incident-status.dto.js';
import { IncidentsService } from './incidents.service.js';

@ApiTags('Incidents')
@ApiBearerAuth()
@Controller('incidents')
export class IncidentsController {
  constructor(private readonly incidentsService: IncidentsService) {}

  @Post()
  @RequirePermissions('incidents.create')
  @HttpCode(201)
  @ResponseMessage('Incidencia reportada correctamente.')
  @ApiOperation({
    summary: 'Reportar una incidencia',
    description:
      'La incidencia se crea en estado REGISTERED con el usuario autenticado. Permite indicar un vínculo de propiedad propio (VERIFIED) o, para gestión, cualquiera.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 403, description: 'Sin permiso o acceso a la propiedad.' })
  create(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreateIncidentDto,
    @Req() request: Request,
  ) {
    return this.incidentsService.create(actor, dto, getRequestContext(request));
  }

  @Get()
  @RequirePermissions('incidents.read')
  @ResponseMessage('Incidencias consultadas correctamente.')
  @ApiOperation({
    summary: 'Listar incidencias',
    description:
      'Quien tiene incidents.manage ve todas las incidencias. Los demás usuarios solo ven las propias. Filtros: status, priority, type y search.',
  })
  list(@CurrentUser() actor: AuthenticatedUser, @Query() query: IncidentsQueryDto) {
    return this.incidentsService.list(actor, query);
  }

  @Get(':id')
  @RequirePermissions('incidents.read')
  @ResponseMessage('Incidencia consultada correctamente.')
  @ApiOperation({
    summary: 'Consultar el detalle de una incidencia',
    description:
      'Incluye seguimiento (updates) y evidencias (attachments). Una incidencia ajena devuelve 404 para usuarios sin incidents.manage.',
  })
  @ApiResponse({ status: 404, description: 'Incidencia no encontrada.' })
  getById(@CurrentUser() actor: AuthenticatedUser, @Param('id', ParseIntPipe) id: number) {
    return this.incidentsService.getById(actor, id);
  }

  @Patch(':id/status')
  @RequirePermissions('incidents.manage')
  @ResponseMessage('Incidencia actualizada correctamente.')
  @ApiOperation({
    summary: 'Actualizar el estado de una incidencia',
    description:
      'Solo gestión. Permite asignar o quitar responsable y añadir un mensaje de seguimiento. Al pasar a RESOLVED o CLOSED se guarda resolvedAt; al reabrir se limpia.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 404, description: 'Incidencia o responsable no encontrado.' })
  updateStatus(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateIncidentStatusDto,
    @Req() request: Request,
  ) {
    return this.incidentsService.updateStatus(actor, id, dto, getRequestContext(request));
  }

  @Post(':id/updates')
  @RequirePermissions('incidents.manage')
  @HttpCode(201)
  @ResponseMessage('Seguimiento registrado correctamente.')
  @ApiOperation({
    summary: 'Registrar un seguimiento de la incidencia',
    description:
      'Solo gestión. Añade una entrada al historial y, si se indica status, actualiza el estado de la incidencia.',
  })
  @ApiResponse({ status: 404, description: 'Incidencia no encontrada.' })
  addUpdate(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateIncidentUpdateDto,
    @Req() request: Request,
  ) {
    return this.incidentsService.addUpdate(actor, id, dto, getRequestContext(request));
  }

  @Post(':id/attachments')
  @RequirePermissions('incidents.read')
  @HttpCode(201)
  @ResponseMessage('Evidencia adjuntada correctamente.')
  @ApiOperation({
    summary: 'Adjuntar una evidencia a la incidencia',
    description:
      'Asocia un archivo existente de la tabla uploads. El usuario debe ser quien reportó la incidencia (con incidents.create) o tener incidents.manage; el archivo debe pertenecer al usuario autenticado. No se permiten evidencias en incidencias CLOSED.',
  })
  @ApiResponse({ status: 403, description: 'Sin permiso o archivo de otro usuario.' })
  @ApiResponse({ status: 404, description: 'Incidencia o archivo no encontrado.' })
  @ApiResponse({ status: 409, description: 'El archivo ya está adjunto.' })
  attachEvidence(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AttachFileDto,
    @Req() request: Request,
  ) {
    return this.incidentsService.attachEvidence(
      actor,
      id,
      dto.fileId,
      getRequestContext(request),
    );
  }
}
