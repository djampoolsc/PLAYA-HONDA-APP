import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../common/decorators/permissions.decorator.js';
import { ResponseMessage } from '../../common/decorators/response-message.decorator.js';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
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
}
