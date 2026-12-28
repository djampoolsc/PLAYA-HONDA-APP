import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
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
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UpdateUserRoleDto } from './dto/update-user-role.dto.js';
import { UpdateUserStatusDto } from './dto/update-user-status.dto.js';
import { UsersQueryDto } from './dto/users-query.dto.js';
import { UsersService } from './users.service.js';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Consultar mi perfil' })
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.getMe(user.id);
  }

  @Patch('me')
  @ResponseMessage('Perfil actualizado correctamente.')
  @ApiOperation({ summary: 'Actualizar nombres y teléfono de mi perfil' })
  updateMe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProfileDto,
    @Req() request: Request,
  ) {
    return this.usersService.updateProfile(user.id, dto, getRequestContext(request));
  }

  @Get()
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'Listar usuarios con paginación, búsqueda y filtros' })
  list(@Query() query: UsersQueryDto) {
    return this.usersService.list(query);
  }

  @Get(':id')
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'Consultar un usuario por ID' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado.' })
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.getById(id);
  }

  @Patch(':id/role')
  @RequirePermissions('roles.manage')
  @ResponseMessage('Rol actualizado correctamente.')
  @ApiOperation({ summary: 'Cambiar el rol de un usuario' })
  @ApiResponse({ status: 400, description: 'Cambio no permitido.' })
  @ApiResponse({ status: 404, description: 'Usuario o rol no encontrado.' })
  changeRole(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserRoleDto,
    @Req() request: Request,
  ) {
    return this.usersService.changeRole(actor, id, dto, getRequestContext(request));
  }

  @Patch(':id/status')
  @RequirePermissions('users.manage')
  @ResponseMessage('Estado actualizado correctamente.')
  @ApiOperation({
    summary: 'Cambiar el estado de un usuario',
    description:
      'Al activar una cuenta PENDING se verifican sus vínculos de propiedad pendientes. Suspender o rechazar revoca las sesiones activas.',
  })
  @ApiResponse({ status: 400, description: 'Cambio no permitido.' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado.' })
  changeStatus(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserStatusDto,
    @Req() request: Request,
  ) {
    return this.usersService.changeStatus(actor, id, dto, getRequestContext(request));
  }
}
