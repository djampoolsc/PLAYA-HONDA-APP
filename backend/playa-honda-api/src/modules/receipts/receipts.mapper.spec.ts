import { describe, expect, it } from 'vitest';

import type { OriginalReceiptRecord } from '../../integrations/original-database/original-database.types.js';
import { computeReceiptStatus, toReceiptDto } from './receipts.mapper.js';

const base: OriginalReceiptRecord = {
  id: 8726,
  propertyCode: '103',
  issueDate: '2026-10-01',
  currency: 'soles',
  amount: 600,
  paidAmount: 600,
  status: 'cancelado',
  type: 'ordinaria',
  observation: 'Cuota Ordinaria - Mantenimiento Octubre 2026',
  paidAt: '2026-11-17 08:01:53',
  createdAt: null,
  updatedAt: null,
};

describe('Mapper de recibos', () => {
  const today = '2026-12-25';

  it('mapea una cuota cancelada como pagada', () => {
    expect(toReceiptDto(base, today)).toMatchObject({
      id: '8726',
      number: 'CUOTA-8726',
      concept: 'Cuota Ordinaria - Mantenimiento Octubre 2026',
      period: 'Octubre 2026',
      issuedAt: '2026-10-01',
      dueAt: '2026-10-31',
      amount: 600,
      currency: 'PEN',
      status: 'pagado',
      paidAt: '2026-11-17',
      propertyCode: '103',
      type: 'ordinaria',
    });
  });

  it('marca vencido un recibo pendiente cuyo mes ya pasó', () => {
    const pending: OriginalReceiptRecord = {
      ...base,
      status: 'pendiente',
      issueDate: '2026-11-01',
      paidAmount: 0,
      paidAt: null,
    };
    const dto = toReceiptDto(pending, today);
    expect(dto.status).toBe('vencido');
    expect(dto.dueAt).toBe('2026-11-30');
    expect('paidAt' in dto).toBe(false);
  });

  it('mantiene pendiente un recibo del mes actual o futuro', () => {
    expect(
      computeReceiptStatus({ status: 'pendiente', issueDate: '2026-12-01' }, today),
    ).toBe('pendiente');
    expect(
      computeReceiptStatus({ status: 'pendiente', issueDate: '2027-01-01' }, today),
    ).toBe('pendiente');
  });

  it('normaliza moneda, concepto alternativo y cuota en dólares', () => {
    const usd: OriginalReceiptRecord = {
      ...base,
      status: 'pendiente',
      currency: 'dolares',
      type: 'extraordinaria',
      observation: null,
      amount: 80,
      paidAmount: 0,
      paidAt: null,
    };
    const dto = toReceiptDto(usd, today);
    expect(dto.currency).toBe('USD');
    expect(dto.concept).toBe('Cuota extraordinaria');
    expect(dto.dueAt).toBe('2026-10-31');

    const unknown = toReceiptDto({ ...usd, type: 'otro-tipo' }, today);
    expect(unknown.concept).toBe('Cuota de mantenimiento');
  });
});
