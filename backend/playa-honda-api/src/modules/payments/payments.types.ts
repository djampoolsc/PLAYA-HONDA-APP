import { PaymentProvider, PaymentStatus } from '../../database/app/entities/enums.js';

export interface PaymentDto {
  id: number;
  userId: number;
  receiptReference: string;
  amount: string;
  currency: string;
  provider: PaymentProvider;
  status: PaymentStatus;
  proofUploadId: number | null;
  paidAt: Date;
  verifiedByUserId: number | null;
  verifiedAt: Date | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}
