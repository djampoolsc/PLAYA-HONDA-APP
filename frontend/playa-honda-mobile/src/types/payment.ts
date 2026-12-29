export type PaymentStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export interface Payment {
  id: number;
  receiptReference: string;
  amount: string;
  currency: string;
  status: PaymentStatus;
  proofUploadId: number | null;
  paidAt: string;
  verifiedAt: string | null;
  notes: string | null;
  createdAt: string;
}
