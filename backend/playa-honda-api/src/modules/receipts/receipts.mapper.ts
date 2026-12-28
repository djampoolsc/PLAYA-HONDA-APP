import {
  formatPeriodLabel,
  lastDayOfMonth,
  toDateKey,
  todayKey,
} from '../../common/utils/date-period.js';
import type { OriginalReceiptRecord } from '../../integrations/original-database/original-database.types.js';

export type ReceiptStatusDto = 'pendiente' | 'pagado' | 'vencido';
export type ReceiptCurrencyDto = 'PEN' | 'USD';

export interface ReceiptDto {
  id: string;
  number: string;
  concept: string;
  period: string;
  issuedAt: string;
  dueAt: string;
  amount: number;
  currency: ReceiptCurrencyDto;
  status: ReceiptStatusDto;
  paidAt?: string;
  propertyCode: string;
  type: string | null;
  observation: string | null;
  paidAmount: number;
}

const TYPE_LABELS: Record<string, string> = {
  ordinaria: 'Cuota ordinaria',
  extraordinaria: 'Cuota extraordinaria',
  alquiler: 'Cuota de alquiler',
  otros: 'Otros conceptos',
};

export function computeReceiptStatus(
  record: Pick<OriginalReceiptRecord, 'status' | 'issueDate'>,
  today = todayKey(),
): ReceiptStatusDto {
  const status = (record.status ?? '').toLowerCase();
  if (status === 'cancelado') {
    return 'pagado';
  }
  const dueAt = lastDayOfMonth(record.issueDate);
  if (dueAt && dueAt < today) {
    return 'vencido';
  }
  return 'pendiente';
}

/** Convierte una cuota original en el recibo que consume la aplicación. */
export function toReceiptDto(record: OriginalReceiptRecord, today = todayKey()): ReceiptDto {
  const status = computeReceiptStatus(record, today);
  const type = record.type?.toLowerCase() || null;
  const concept =
    record.observation?.trim() ||
    (type ? TYPE_LABELS[type] : undefined) ||
    'Cuota de mantenimiento';
  const issuedAt = toDateKey(record.issueDate);
  const dueAt = lastDayOfMonth(record.issueDate);
  const currency: ReceiptCurrencyDto = record.currency === 'dolares' ? 'USD' : 'PEN';

  return {
    id: String(record.id),
    number: `CUOTA-${record.id}`,
    concept,
    period: formatPeriodLabel(issuedAt),
    issuedAt,
    dueAt,
    amount: record.amount,
    currency,
    status,
    ...(status === 'pagado' && record.paidAt ? { paidAt: toDateKey(record.paidAt) } : {}),
    propertyCode: record.propertyCode,
    type,
    observation: record.observation,
    paidAmount: record.paidAmount,
  };
}
