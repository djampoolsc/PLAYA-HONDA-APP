import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
import { APP_CONNECTION } from '../../database/connection-names.js';
import { PaymentProvider, PaymentStatus } from '../../database/app/entities/enums.js';
import { Payment } from '../../database/app/entities/payment.entity.js';
import { Upload } from '../../database/app/entities/upload.entity.js';
import type { CreatePaymentDto } from './dto/create-payment.dto.js';
import type { VerifyPaymentDto } from './dto/verify-payment.dto.js';
import type { PaymentDto } from './payments.types.js';

function toDto(payment: Payment): PaymentDto {
  return {
    id: payment.id,
    userId: payment.userId,
    receiptReference: payment.receiptReference,
    amount: payment.amount,
    currency: payment.currency,
    provider: payment.provider,
    status: payment.status,
    proofUploadId: payment.proofUploadId,
    paidAt: payment.paidAt,
    verifiedByUserId: payment.verifiedByUserId,
    verifiedAt: payment.verifiedAt,
    notes: payment.notes,
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
  };
}

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment, APP_CONNECTION)
    private readonly paymentsRepository: Repository<Payment>,
    @InjectRepository(Upload, APP_CONNECTION)
    private readonly uploadsRepository: Repository<Upload>,
  ) {}

  async list(actor: AuthenticatedUser): Promise<PaymentDto[]> {
    const isManager = actor.permissions.includes('payments.manage');
    const payments = await this.paymentsRepository.find({
      where: isManager ? {} : { userId: actor.id },
      order: { createdAt: 'DESC' },
    });
    return payments.map(toDto);
  }

  async create(actor: AuthenticatedUser, dto: CreatePaymentDto): Promise<PaymentDto> {
    const proof = await this.uploadsRepository.findOne({
      where: { id: dto.proofUploadId },
    });
    if (!proof || proof.uploaderUserId !== actor.id) {
      throw new ForbiddenException('El comprobante no pertenece al usuario.');
    }
    const paidAt = new Date(dto.paidAt);
    if (!Number.isFinite(paidAt.getTime())) {
      throw new BadRequestException('Fecha de pago inválida.');
    }
    const payment = await this.paymentsRepository.save(
      this.paymentsRepository.create({
        userId: actor.id,
        receiptReference: dto.receiptReference.trim(),
        amount: dto.amount.toFixed(2),
        currency: 'PEN',
        provider: PaymentProvider.MANUAL,
        status: PaymentStatus.PENDING,
        proofUploadId: dto.proofUploadId,
        paidAt,
        verifiedByUserId: null,
        verifiedAt: null,
        notes: dto.notes?.trim() || null,
      }),
    );
    return toDto(payment);
  }

  async verify(
    actor: AuthenticatedUser,
    id: number,
    dto: VerifyPaymentDto,
  ): Promise<PaymentDto> {
    if (!actor.permissions.includes('payments.manage')) {
      throw new ForbiddenException('No tienes permisos para verificar pagos.');
    }
    const payment = await this.paymentsRepository.findOne({ where: { id } });
    if (!payment) {
      throw new NotFoundException('Pago no encontrado.');
    }
    if (payment.status !== PaymentStatus.PENDING) {
      throw new BadRequestException('El pago ya fue procesado.');
    }
    payment.status = dto.status;
    payment.verifiedByUserId = actor.id;
    payment.verifiedAt = new Date();
    payment.notes = dto.notes?.trim() || payment.notes;
    return toDto(await this.paymentsRepository.save(payment));
  }
}
