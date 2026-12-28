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
import { CreateVisitorDto } from './dto/create-visitor.dto.js';
import { UpdateVisitorDto } from './dto/update-visitor.dto.js';
import { ValidateQrDto } from './dto/validate-qr.dto.js';
import { VisitorsQueryDto } from './dto/visitors-query.dto.js';
import { VisitorsService } from './visitors.service.js';

@ApiTags('Visitors')
@ApiBearerAuth()
@Controller('visitors')
export class VisitorsController {
  constructor(private readonly visitorsService: VisitorsService) {}

  @Post()
  @RequirePermissions('visitors.create')
  @HttpCode(201)
  @ResponseMessage('Invitado registrado correctamente.')
  @ApiOperation({
    summary: 'Registrar un invitado',
    description:
      'Los residentes registran invitados PENDING para sus propiedades verificadas. Administración, seguridad o personal con visitors.manage los registran ya AUTHORIZED. El backend genera el código de autorización del QR.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos o vínculo requerido.' })
  @ApiResponse({ status: 403, description: 'Sin permiso o acceso a la propiedad.' })
  create(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreateVisitorDto,
    @Req() request: Request,
  ) {
    return this.visitorsService.create(actor, dto, getRequestContext(request));
  }

  @Get()
  @RequirePermissions('visitors.read')
  @ResponseMessage('Invitados consultados correctamente.')
  @ApiOperation({
    summary: 'Listar invitados e historial',
    description:
      'Quien tiene visitors.manage ve todos los invitados. Los residentes solo ven los invitados registrados por ellos o asociados a sus propiedades.',
  })
  list(@CurrentUser() actor: AuthenticatedUser, @Query() query: VisitorsQueryDto) {
    return this.visitorsService.list(actor, query);
  }

  @Post('validate-qr')
  @RequirePermissions('visitors.validate')
  @HttpCode(200)
  @ResponseMessage('Código QR validado correctamente.')
  @ApiOperation({
    summary: 'Validar código QR y registrar ingreso o salida',
    description:
      'La primera lectura válida de un invitado AUTHORIZED en la fecha de visita registra el ingreso (CHECKED_IN). La siguiente lectura registra la salida (CHECKED_OUT). Toda validación ocurre en el backend.',
  })
  @ApiResponse({ status: 400, description: 'El invitado no está autorizado o el QR no es válido para hoy.' })
  @ApiResponse({ status: 404, description: 'Código de autorización no encontrado.' })
  validateQr(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: ValidateQrDto,
    @Req() request: Request,
  ) {
    return this.visitorsService.validateQr(actor, dto, getRequestContext(request));
  }

  @Get(':id')
  @RequirePermissions('visitors.read')
  @ResponseMessage('Invitado consultado correctamente.')
  @ApiOperation({ summary: 'Consultar un invitado por su identificador' })
  @ApiResponse({ status: 404, description: 'Invitado no encontrado.' })
  getById(@CurrentUser() actor: AuthenticatedUser, @Param('id', ParseIntPipe) id: number) {
    return this.visitorsService.getById(actor, id);
  }

  @Patch(':id')
  @RequirePermissions('visitors.read')
  @ResponseMessage('Invitado actualizado correctamente.')
  @ApiOperation({
    summary: 'Modificar un invitado o cambiar su autorización',
    description:
      'Los datos solo se modifican en estado PENDING o AUTHORIZED. Solo visitors.manage puede autorizar o rechazar un invitado PENDING mediante el campo status.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos o estado no modificable.' })
  @ApiResponse({ status: 403, description: 'Sin permiso para modificar o cambiar el estado.' })
  @ApiResponse({ status: 404, description: 'Invitado no encontrado.' })
  update(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateVisitorDto,
    @Req() request: Request,
  ) {
    return this.visitorsService.update(actor, id, dto, getRequestContext(request));
  }

  @Post(':id/cancel')
  @RequirePermissions('visitors.read')
  @HttpCode(200)
  @ResponseMessage('Invitado cancelado correctamente.')
  @ApiOperation({
    summary: 'Cancelar un invitado',
    description:
      'Permitido para el residente que registró el invitado o para quien tenga visitors.manage, solo si el invitado está PENDING o AUTHORIZED.',
  })
  @ApiResponse({ status: 400, description: 'El invitado no se puede cancelar en su estado actual.' })
  @ApiResponse({ status: 403, description: 'Sin permiso para cancelar.' })
  @ApiResponse({ status: 404, description: 'Invitado no encontrado.' })
  cancel(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request,
  ) {
    return this.visitorsService.cancel(actor, id, getRequestContext(request));
  }
}
