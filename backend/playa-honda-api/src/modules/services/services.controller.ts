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
import { CreateServiceReadingDto } from './dto/create-service-reading.dto.js';
import { UpdateServiceReadingDto } from './dto/update-service-reading.dto.js';
import { RecordedReadingsQueryDto } from './dto/recorded-readings-query.dto.js';
import { ServicesQueryDto } from './dto/services-query.dto.js';
import { ServicesService } from './services.service.js';

@ApiTags('Services')
@ApiBearerAuth()
@Controller('services')
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Get('water')
  @RequirePermissions('services.read')
  @ResponseMessage('Lecturas de agua consultadas correctamente.')
  @ApiOperation({
    summary: 'Consultar lecturas de agua',
    description:
      'Consulta la tabla Servicios de la base original. Administración (properties.manage) ve todas las propiedades; los demás roles solo las de sus propiedades con vínculo VERIFIED.',
  })
  @ApiResponse({ status: 400, description: 'Filtros inválidos.' })
  @ApiResponse({ status: 403, description: 'Sin acceso a la propiedad indicada.' })
  getWater(@CurrentUser() actor: AuthenticatedUser, @Query() query: ServicesQueryDto) {
    return this.servicesService.getReadings('water', actor, query);
  }

  @Get('electricity')
  @RequirePermissions('services.read')
  @ResponseMessage('Lecturas de electricidad consultadas correctamente.')
  @ApiOperation({ summary: 'Consultar lecturas de electricidad' })
  @ApiResponse({ status: 400, description: 'Filtros inválidos.' })
  @ApiResponse({ status: 403, description: 'Sin acceso a la propiedad indicada.' })
  getElectricity(@CurrentUser() actor: AuthenticatedUser, @Query() query: ServicesQueryDto) {
    return this.servicesService.getReadings('electricity', actor, query);
  }

  @Post('readings')
  @RequirePermissions('services.record')
  @HttpCode(201)
  @ResponseMessage('Lectura de servicios registrada correctamente.')
  @ApiOperation({
    summary: 'Registrar lectura de luz y agua de una propiedad',
    description:
      'El personal escanea el QR de la propiedad y envía las lecturas actuales. El backend valida la propiedad, calcula el consumo con la lectura anterior y rechaza lecturas menores o duplicadas para la misma fecha.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos o lectura menor a la anterior.' })
  @ApiResponse({ status: 404, description: 'Propiedad no encontrada.' })
  @ApiResponse({ status: 409, description: 'Ya existe una lectura para esa propiedad en la fecha.' })
  recordReading(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreateServiceReadingDto,
    @Req() request: Request,
  ) {
    return this.servicesService.record(actor, dto, getRequestContext(request));
  }

  @Get('readings')
  @RequirePermissions('services.manage')
  @ResponseMessage('Lecturas registradas consultadas correctamente.')
  @ApiOperation({ summary: 'Listar lecturas registradas por el personal' })
  listRecorded(@Query() query: RecordedReadingsQueryDto) {
    return this.servicesService.listRecorded(query);
  }

  @Get('readings/property/:propertyCode')
  @RequirePermissions('services.record')
  @ResponseMessage('Propiedad consultada correctamente.')
  @ApiOperation({
    summary: 'Consultar propiedad y lecturas anteriores para el formulario por QR',
    description:
      'Busca la propiedad en la base original y devuelve la última lectura de luz y agua (registrada en la app o en la tabla Servicios) y el registro de hoy si ya existe.',
  })
  @ApiResponse({ status: 404, description: 'Propiedad no encontrada.' })
  getPropertyContext(@Param('propertyCode') propertyCode: string) {
    return this.servicesService.getPropertyContext(propertyCode);
  }

  @Get('readings/:id')
  @RequirePermissions('services.manage')
  @ResponseMessage('Lectura consultada correctamente.')
  @ApiOperation({ summary: 'Consultar una lectura registrada por su identificador' })
  @ApiResponse({ status: 404, description: 'Lectura no encontrada.' })
  getRecordedById(@Param('id', ParseIntPipe) id: number) {
    return this.servicesService.getRecordedById(id);
  }

  @Patch('readings/:id')
  @RequirePermissions('services.manage')
  @ResponseMessage('Lectura actualizada correctamente.')
  @ApiOperation({
    summary: 'Editar una lectura registrada',
    description:
      'Permite cambiar propiedad, fecha, lecturas de luz y agua y observaciones. Recalcula el consumo con la lectura anterior y rechaza fechas futuras, lecturas menores o duplicados.',
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos o lectura menor a la anterior.' })
  @ApiResponse({ status: 404, description: 'Lectura o propiedad no encontrada.' })
  @ApiResponse({ status: 409, description: 'Ya existe una lectura para esa propiedad en la fecha.' })
  updateReading(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateServiceReadingDto,
    @Req() request: Request,
  ) {
    return this.servicesService.update(actor, id, dto, getRequestContext(request));
  }

  @Delete('readings/:id')
  @RequirePermissions('services.manage')
  @ResponseMessage('Lectura eliminada correctamente.')
  @ApiOperation({ summary: 'Eliminar una lectura registrada' })
  @ApiResponse({ status: 404, description: 'Lectura no encontrada.' })
  removeReading(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request,
  ) {
    return this.servicesService.remove(actor, id, getRequestContext(request));
  }
}
