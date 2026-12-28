import type { ReceiptStatus } from '../types/receipt';

export type ReceiptStatusTone = 'warning' | 'success' | 'danger';

export const RECEIPT_STATUS_META: Record<ReceiptStatus, { label: string; tone: ReceiptStatusTone }> = {
  pendiente: { label: 'Pendiente', tone: 'warning' },
  pagado: { label: 'Pagado', tone: 'success' },
  vencido: { label: 'Vencido', tone: 'danger' },
};
