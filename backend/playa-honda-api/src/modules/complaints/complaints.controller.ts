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
import { ComplaintsService } from './complaints.service.js';
import { ComplaintsQueryDto } from './dto/complaints-query.dto.js';
import { CreateComplaintUpdateDto } from './dto/create-complaint-update.dto.js';
import { CreateComplaintDto } from './dto/create-complaint.dto.js';
import { UpdateComplaintDto } from './dto/update-complaint.dto.js';

@ApiTags('Complaints')
@ApiBearerAuth()
@Controller('complaints')
export class ComplaintsController {
  constructor(private readonly complaintsService: ComplaintsService) {}

  @Post()
  @RequirePermissions('complaints.create')
  @HttpCode(201)
  @ResponseMessage('Reclamo registrado correctamente.')
  @ApiOperation({
    summary: 'Registrar un reclamo',
    description:
      'El reclamo se crea en estado REGISTERED con el usuario autenticado. Permite indicar un vínculo de propiedad propio (VERIFIED) o, para gestión, cualquiera.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 403, description: 'Sin permiso o acceso a la propiedad.' })
  create(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreateComplaintDto,
    @Req() request: Request,
  ) {
    return this.complaintsService.create(actor, dto, getRequestContext(request));
  }

  @Get()
  @RequirePermissions('complaints.read')
  @ResponseMessage('Reclamos consultados correctamente.')
  @ApiOperation({
    summary: 'Listar reclamos',
    description:
      'Quien tiene complaints.manage ve todos los reclamos. Los demás usuarios solo ven sus reclamos propios. Filtros: status, category y search.',
  })
  list(@CurrentUser() actor: AuthenticatedUser, @Query() query: ComplaintsQueryDto) {
    return this.complaintsService.list(actor, query);
  }

  @Get(':id')
  @RequirePermissions('complaints.read')
  @ResponseMessage('Reclamo consultado correctamente.')
  @ApiOperation({
    summary: 'Consultar el detalle de un reclamo',
    description:
      'Incluye seguimiento (updates) y evidencias (attachments). Un reclamo ajeno devuelve 404 para usuarios sin complaints.manage.',
  })
  @ApiResponse({ status: 404, description: 'Reclamo no encontrado.' })
  getById(@CurrentUser() actor: AuthenticatedUser, @Param('id', ParseIntPipe) id: number) {
    return this.complaintsService.getById(actor, id);
  }

  @Patch(':id')
  @RequirePermissions('complaints.manage')
  @ResponseMessage('Reclamo actualizado correctamente.')
  @ApiOperation({
    summary: 'Actualizar estado, responsable o respuesta administrativa',
    description:
      'Solo gestión. Al registrar adminResponse se guarda respondedByUserId, respondedAt y se añade la respuesta al seguimiento.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos o sin cambios.' })
  @ApiResponse({ status: 404, description: 'Reclamo o responsable no encontrado.' })
  update(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateComplaintDto,
    @Req() request: Request,
  ) {
    return this.complaintsService.update(actor, id, dto, getRequestContext(request));
  }

  @Post(':id/updates')
  @RequirePermissions('complaints.manage')
  @HttpCode(201)
  @ResponseMessage('Seguimiento registrado correctamente.')
  @ApiOperation({
    summary: 'Registrar un seguimiento del reclamo',
    description:
      'Solo gestión. Añade una entrada al historial y, si se indica status, actualiza el estado del reclamo.',
  })
  @ApiResponse({ status: 404, description: 'Reclamo no encontrado.' })
  addUpdate(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateComplaintUpdateDto,
    @Req() request: Request,
  ) {
    return this.complaintsService.addUpdate(actor, id, dto, getRequestContext(request));
  }

  @Post(':id/attachments')
  @RequirePermissions('complaints.read')
  @HttpCode(201)
  @ResponseMessage('Evidencia adjuntada correctamente.')
  @ApiOperation({
    summary: 'Adjuntar una evidencia al reclamo',
    description:
      'Asocia un archivo existente de la tabla uploads. El usuario debe ser el propietario del reclamo (con complaints.create) o tener complaints.manage; el archivo debe pertenecer al usuario autenticado. No se permiten evidencias en reclamos CLOSED.',
  })
  @ApiResponse({ status: 403, description: 'Sin permiso o archivo de otro usuario.' })
  @ApiResponse({ status: 404, description: 'Reclamo o archivo no encontrado.' })
  @ApiResponse({ status: 409, description: 'El archivo ya está adjunto.' })
  attachEvidence(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AttachFileDto,
    @Req() request: Request,
  ) {
    return this.complaintsService.attachEvidence(
      actor,
      id,
      dto.fileId,
      getRequestContext(request),
    );
  }
}
