import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RequirePermissions } from '../../common/decorators/permissions.decorator.js';
import { ResponseMessage } from '../../common/decorators/response-message.decorator.js';
import { AuditLogsQueryDto } from './dto/audit-logs-query.dto.js';
import { AuditService } from './audit.service.js';

@ApiTags('Audit')
@ApiBearerAuth()
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @RequirePermissions('audit.read')
  @ResponseMessage('Auditoría consultada correctamente.')
  @ApiOperation({
    summary: 'Consultar los registros de auditoría',
    description:
      'Requiere el permiso audit.read. Admite filtros por module, action, userId, entityType, entityId, rango de fechas (from, to) y búsqueda en acción o descripción. Incluye paginación y orden controlado.',
  })
  @ApiResponse({ status: 403, description: 'Sin permiso audit.read.' })
  list(@Query() query: AuditLogsQueryDto) {
    return this.auditService.list(query);
  }
}
