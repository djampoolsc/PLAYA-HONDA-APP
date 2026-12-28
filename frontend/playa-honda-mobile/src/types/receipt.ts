export type ReceiptStatus = 'pendiente' | 'pagado' | 'vencido';

export type ReceiptCurrency = 'PEN' | 'USD';

export interface Receipt {
  id: string;
  number: string;
  concept: string;
  period: string;
  issuedAt: string;
  dueAt: string;
  amount: number;
  /** Moneda de la cuota: soles (PEN) o dólares (USD). */
  currency: ReceiptCurrency;
  status: ReceiptStatus;
  paidAt?: string;
}
