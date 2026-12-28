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
  Put,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../common/decorators/permissions.decorator.js';
import { ResponseMessage } from '../../common/decorators/response-message.decorator.js';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
import { getRequestContext } from '../../common/utils/request-context.js';
import { CreateRoleDto } from './dto/create-role.dto.js';
import { SetRolePermissionsDto } from './dto/set-role-permissions.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';
import { RolesService } from './roles.service.js';

@ApiTags('Roles')
@ApiBearerAuth()
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'Listar roles configurados con sus permisos' })
  list() {
    return this.rolesService.listRoles();
  }

  @Post()
  @RequirePermissions('roles.manage')
  @HttpCode(201)
  @ResponseMessage('Rol creado correctamente.')
  @ApiOperation({ summary: 'Crear un rol configurable' })
  @ApiResponse({ status: 409, description: 'Ya existe un rol con ese código.' })
  create(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreateRoleDto,
    @Req() request: Request,
  ) {
    return this.rolesService.createRole(dto, actor, getRequestContext(request));
  }

  @Patch(':id')
  @RequirePermissions('roles.manage')
  @ResponseMessage('Rol actualizado correctamente.')
  @ApiOperation({ summary: 'Actualizar nombre y descripción de un rol' })
  update(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRoleDto,
    @Req() request: Request,
  ) {
    return this.rolesService.updateRole(id, dto, actor, getRequestContext(request));
  }

  @Put(':id/permissions')
  @RequirePermissions('roles.manage')
  @ResponseMessage('Permisos del rol actualizados correctamente.')
  @ApiOperation({ summary: 'Reemplazar los permisos de un rol' })
  setPermissions(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SetRolePermissionsDto,
    @Req() request: Request,
  ) {
    return this.rolesService.setPermissions(id, dto, actor, getRequestContext(request));
  }

  @Delete(':id')
  @RequirePermissions('roles.manage')
  @ResponseMessage('Rol eliminado correctamente.')
  @ApiOperation({ summary: 'Eliminar un rol configurable sin usuarios asignados' })
  @ApiResponse({ status: 409, description: 'El rol tiene usuarios asignados.' })
  remove(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request,
  ) {
    return this.rolesService.deleteRole(id, actor, getRequestContext(request));
  }
}
