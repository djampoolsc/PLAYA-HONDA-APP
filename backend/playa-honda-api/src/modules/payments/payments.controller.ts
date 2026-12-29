import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../common/decorators/permissions.decorator.js';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';
import { VerifyPaymentDto } from './dto/verify-payment.dto.js';
import { PaymentsService } from './payments.service.js';

@ApiTags('Payments')
@ApiBearerAuth()
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get()
  @RequirePermissions('payments.read')
  list(@CurrentUser() actor: AuthenticatedUser) {
    return this.paymentsService.list(actor);
  }

  @Post()
  @RequirePermissions('payments.create')
  @HttpCode(201)
  create(@CurrentUser() actor: AuthenticatedUser, @Body() dto: CreatePaymentDto) {
    return this.paymentsService.create(actor, dto);
  }

  @Patch(':id/verify')
  @RequirePermissions('payments.manage')
  verify(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: VerifyPaymentDto,
  ) {
    return this.paymentsService.verify(actor, id, dto);
  }
}
