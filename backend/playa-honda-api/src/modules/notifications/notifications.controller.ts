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
import { CreateNotificationDto } from './dto/create-notification.dto.js';
import { NotificationsQueryDto } from './dto/notifications-query.dto.js';
import { RegisterDeviceDto } from './dto/register-device.dto.js';
import { NotificationsService } from './notifications.service.js';

@ApiTags('Notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ResponseMessage('Notificaciones consultadas correctamente.')
  @ApiOperation({
    summary: 'Listar las notificaciones del usuario autenticado',
    description:
      'Devuelve solo las notificaciones propias, con paginación, filtros isRead, type y search, orden controlado (createdAt, readAt, title) y el total de no leídas.',
  })
  list(@CurrentUser() actor: AuthenticatedUser, @Query() query: NotificationsQueryDto) {
    return this.notificationsService.list(actor, query);
  }

  @Post()
  @RequirePermissions('notifications.manage')
  @HttpCode(201)
  @ResponseMessage('Notificación enviada correctamente.')
  @ApiOperation({
    summary: 'Crear y enviar una notificación a un usuario',
    description:
      'Crea la notificación y registra un intento de envío push por cada dispositivo del usuario con token FCM. Si Firebase no está configurado, los envíos quedan como SKIPPED y la notificación se guarda igual.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  @ApiResponse({ status: 403, description: 'Sin permiso notifications.manage.' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado.' })
  send(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreateNotificationDto,
    @Req() request: Request,
  ) {
    return this.notificationsService.send(actor, dto, getRequestContext(request));
  }

  @Post('devices')
  @HttpCode(200)
  @ResponseMessage('Dispositivo registrado correctamente.')
  @ApiOperation({
    summary: 'Registrar o actualizar un dispositivo del usuario autenticado',
    description:
      'Asocia el dispositivo al usuario. Si el token FCM ya estaba asociado a otro usuario, se reasigna. Devuelve el dispositivo sin exponer el token.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos.' })
  registerDevice(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: RegisterDeviceDto,
    @Req() request: Request,
  ) {
    return this.notificationsService.registerDevice(actor, dto, getRequestContext(request));
  }

  @Patch(':id/read')
  @HttpCode(200)
  @ResponseMessage('Notificación marcada como leída.')
  @ApiOperation({
    summary: 'Marcar una notificación propia como leída',
    description: 'Solo permite marcar notificaciones del usuario autenticado. Es idempotente.',
  })
  @ApiResponse({ status: 404, description: 'Notificación no encontrada.' })
  markRead(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request,
  ) {
    return this.notificationsService.markRead(actor, id, getRequestContext(request));
  }
}
