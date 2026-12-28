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
import { CreatePropertyLinkDto } from './dto/create-property-link.dto.js';
import { CreateOriginalPropertyDto } from './dto/create-original-property.dto.js';
import { UpdateOriginalPropertyDto } from './dto/update-original-property.dto.js';
import { PropertiesQueryDto } from './dto/properties-query.dto.js';
import { PropertyLinksQueryDto } from './dto/property-links-query.dto.js';
import { PropertiesService } from './properties.service.js';

@ApiTags('Properties')
@ApiBearerAuth()
@Controller('properties')
export class PropertiesController {
  constructor(private readonly propertiesService: PropertiesService) {}

  @Get()
  @RequirePermissions('properties.read')
  @ResponseMessage('Propiedades consultadas correctamente.')
  @ApiOperation({
    summary: 'Listar propiedades',
    description:
      'Administración (properties.manage) ve todas las propiedades de la intranet. Los demás roles solo ven sus propiedades con vínculo VERIFIED.',
  })
  list(@CurrentUser() actor: AuthenticatedUser, @Query() query: PropertiesQueryDto) {
    return this.propertiesService.list(actor, query);
  }

  @Post()
  @RequirePermissions('properties.manage')
  @HttpCode(201)
  @ResponseMessage('Propiedad creada correctamente.')
  @ApiOperation({ summary: 'Crear una propiedad en la base original' })
  createOriginalProperty(@Body() dto: CreateOriginalPropertyDto) {
    return this.propertiesService.createOriginalProperty(dto);
  }

  @Patch(':id')
  @RequirePermissions('properties.manage')
  @ResponseMessage('Propiedad actualizada correctamente.')
  @ApiOperation({ summary: 'Actualizar una propiedad en la base original' })
  updateOriginalProperty(
    @Param('id') propertyCode: string,
    @Body() dto: UpdateOriginalPropertyDto,
  ) {
    return this.propertiesService.updateOriginalProperty(propertyCode, dto);
  }

  @Delete(':id')
  @RequirePermissions('properties.manage')
  @ResponseMessage('Propiedad eliminada correctamente.')
  @ApiOperation({ summary: 'Eliminar una propiedad de la base original' })
  deleteOriginalProperty(@Param('id') propertyCode: string) {
    return this.propertiesService.deleteOriginalProperty(propertyCode);
  }

  @Get('links')
  @RequirePermissions('properties.manage')
  @ResponseMessage('Vínculos de propiedad consultados correctamente.')
  @ApiOperation({ summary: 'Listar vínculos entre usuarios y propiedades' })
  listLinks(@Query() query: PropertyLinksQueryDto) {
    return this.propertiesService.listLinks(query);
  }

  @Post('links')
  @RequirePermissions('properties.manage')
  @HttpCode(201)
  @ResponseMessage('Vínculo de propiedad creado correctamente.')
  @ApiOperation({
    summary: 'Vincular un usuario con una propiedad',
    description:
      'Verifica el DNI del usuario contra la base original (propietario activo y código/partida). El vínculo queda VERIFIED.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos o titularidad no verificada.' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado.' })
  @ApiResponse({ status: 409, description: 'El usuario ya está vinculado a la propiedad.' })
  createLink(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreatePropertyLinkDto,
    @Req() request: Request,
  ) {
    return this.propertiesService.createLink(actor, dto, getRequestContext(request));
  }

  @Delete('links/:id')
  @RequirePermissions('properties.manage')
  @ResponseMessage('Vínculo revocado correctamente.')
  @ApiOperation({ summary: 'Revocar un vínculo de propiedad' })
  @ApiResponse({ status: 404, description: 'Vínculo no encontrado.' })
  revokeLink(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request,
  ) {
    return this.propertiesService.revokeLink(actor, id, getRequestContext(request));
  }

  @Get(':id/owners')
  @RequirePermissions('properties.manage')
  @ResponseMessage('Propietarios autorizados consultados correctamente.')
  @ApiOperation({ summary: 'Consultar los usuarios autorizados de una propiedad' })
  @ApiResponse({ status: 404, description: 'Propiedad no encontrada.' })
  getOwners(@Param('id') id: string) {
    return this.propertiesService.getAuthorizedOwners(id);
  }

  @Get(':id')
  @RequirePermissions('properties.read')
  @ResponseMessage('Propiedad consultada correctamente.')
  @ApiOperation({
    summary: 'Consultar una propiedad por su código',
    description:
      'Incluye ubicación, manzana, lote, partida, cuotas y datos del propietario de la intranet. Los usuarios sin properties.manage solo acceden a propiedades con vínculo VERIFIED.',
  })
  @ApiResponse({ status: 404, description: 'Propiedad no encontrada.' })
  getById(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string) {
    return this.propertiesService.getById(actor, id);
  }
}
