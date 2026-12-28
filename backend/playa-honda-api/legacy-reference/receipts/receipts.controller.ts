import { Controller, Get, NotFoundException, Param, Req, UseGuards } from '@nestjs/common';

import { AuthGuard } from '../auth/auth.guard.js';
import type { AuthedRequest } from '../auth/auth.guard.js';
import { getPropertyCodes } from '../auth/owners.js';
import { query } from '../database.js';
import { formatPeriod, lastDayOfMonth, toDateKey, todayKey } from '../format.js';

interface CuotaRow {
  id_cuota: number;
  codigo: string | null;
  fecha: string | null;
  moneda: string | null;
  cuota: number | null;
  monto_pagado: number | null;
  estado: string | null;
  observacion: string | null;
  fecha_cancelado: string | null;
  oculto: string | null;
  tipo: string | null;
}

const TYPE_LABELS: Record<string, string> = {
  ordinaria: 'Cuota ordinaria',
  extraordinaria: 'Cuota extraordinaria',
  alquiler: 'Cuota de alquiler',
  otros: 'Otros conceptos',
};

function mapReceipt(row: CuotaRow) {
  const today = todayKey();
  const dueAt = lastDayOfMonth(row.fecha);
  const estado = (row.estado ?? '').trim().toLowerCase();
  const paid = estado === 'cancelado';
  const status = paid ? 'pagado' : dueAt && dueAt < today ? 'vencido' : 'pendiente';
  const tipo = (row.tipo ?? '').trim().toLowerCase();
  const concept = (row.observacion ?? '').trim() || TYPE_LABELS[tipo] || 'Cuota de mantenimiento';

  return {
    id: String(row.id_cuota),
    number: `CUOTA-${row.id_cuota}`,
    concept,
    period: formatPeriod(row.fecha),
    issuedAt: toDateKey(row.fecha),
    dueAt,
    amount: Number(row.cuota ?? 0),
    currency: row.moneda === 'dolares' ? 'USD' : 'PEN',
    status,
    ...(paid && row.fecha_cancelado ? { paidAt: toDateKey(row.fecha_cancelado) } : {}),
  };
}

@Controller('receipts')
@UseGuards(AuthGuard)
export class ReceiptsController {
  @Get()
  async list(@Req() request: AuthedRequest) {
    const codes = await getPropertyCodes(request.ownerId);
    if (codes.length === 0) {
      return [];
    }
    const placeholders = codes.map(() => '?').join(', ');
    const rows = await query<CuotaRow[]>(
      `SELECT id_cuota, codigo, fecha, moneda, cuota, monto_pagado, estado, observacion, fecha_cancelado, oculto, tipo
         FROM Cuotas
        WHERE codigo IN (${placeholders})
          AND (oculto IS NULL OR oculto <> 'si')
        ORDER BY fecha DESC, id_cuota DESC`,
      codes,
    );
    return rows.map(mapReceipt);
  }

  @Get(':id')
  async detail(@Req() request: AuthedRequest, @Param('id') id: string) {
    if (!/^\d+$/.test(id)) {
      throw new NotFoundException('El recibo que buscas no existe.');
    }
    const codes = await getPropertyCodes(request.ownerId);
    if (codes.length === 0) {
      throw new NotFoundException('El recibo que buscas no existe.');
    }
    const placeholders = codes.map(() => '?').join(', ');
    const rows = await query<CuotaRow[]>(
      `SELECT id_cuota, codigo, fecha, moneda, cuota, monto_pagado, estado, observacion, fecha_cancelado, oculto, tipo
         FROM Cuotas
        WHERE id_cuota = ?
          AND codigo IN (${placeholders})
          AND (oculto IS NULL OR oculto <> 'si')
        LIMIT 1`,
      [Number(id), ...codes],
    );
    if (rows.length === 0) {
      throw new NotFoundException('El recibo que buscas no existe.');
    }
    return mapReceipt(rows[0]);
  }
}
