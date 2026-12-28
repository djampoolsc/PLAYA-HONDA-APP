import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../common/decorators/permissions.decorator.js';
import { ResponseMessage } from '../../common/decorators/response-message.decorator.js';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
import { ReceiptsQueryDto } from './dto/receipts-query.dto.js';
import { ReceiptsService } from './receipts.service.js';

@ApiTags('Receipts')
@ApiBearerAuth()
@Controller('receipts')
export class ReceiptsController {
  constructor(private readonly receiptsService: ReceiptsService) {}

  @Get()
  @RequirePermissions('receipts.read')
  @ResponseMessage('Recibos consultados correctamente.')
  @ApiOperation({
    summary: 'Listar recibos',
    description:
      'Consulta recibos desde la base original. Administración (properties.manage) ve todos; los demás roles solo los de sus propiedades con vínculo VERIFIED. Las cuotas ocultas no se muestran.',
  })
  @ApiResponse({ status: 400, description: 'Filtros inválidos.' })
  @ApiResponse({ status: 403, description: 'Sin acceso a la propiedad indicada.' })
  list(@CurrentUser() actor: AuthenticatedUser, @Query() query: ReceiptsQueryDto) {
    return this.receiptsService.list(actor, query);
  }

  @Get(':id')
  @RequirePermissions('receipts.read')
  @ResponseMessage('Recibo consultado correctamente.')
  @ApiOperation({ summary: 'Consultar un recibo por ID' })
  @ApiResponse({ status: 404, description: 'El recibo no existe o no está autorizado.' })
  getById(@CurrentUser() actor: AuthenticatedUser, @Param('id', ParseIntPipe) id: number) {
    return this.receiptsService.getById(actor, id);
  }
}
