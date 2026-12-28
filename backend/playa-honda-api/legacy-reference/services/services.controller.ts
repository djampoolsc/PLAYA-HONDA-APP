import { Controller, Get, Req, UseGuards } from '@nestjs/common';

import { AuthGuard } from '../auth/auth.guard.js';
import type { AuthedRequest } from '../auth/auth.guard.js';
import { getPropertyCodes } from '../auth/owners.js';
import { query } from '../database.js';
import { formatPeriod, toDateKey } from '../format.js';

interface ServicioRow {
  id_servicio: number;
  codigo: string | null;
  fecha: string | null;
  luz_lectura_inicial: number | null;
  luz_lectura_final: number | null;
  luz_consumo: number | null;
  agua_lectura_inicial: number | null;
  agua_lectura_final: number | null;
  agua_consumo: number | null;
  monto_pagado: number | null;
  fecha_pago: string | null;
  observaciones: string | null;
}

function mapReading(
  row: ServicioRow,
  utility: 'water' | 'electricity',
  previous: number | null,
  current: number | null,
  consumption: number | null,
) {
  const previousReading = Number(previous ?? 0);
  const currentReading = current != null ? Number(current) : previousReading + Number(consumption ?? 0);
  const paid = row.fecha_pago != null || Number(row.monto_pagado ?? 0) > 0;
  const note = (row.observaciones ?? '').trim();
  const readingDate = toDateKey(row.fecha);

  return {
    id: `${utility}-${row.id_servicio}`,
    utility,
    period: formatPeriod(row.fecha),
    monthKey: readingDate.slice(0, 7),
    readingDate,
    previousReading,
    currentReading,
    status: paid ? 'validada' : 'pendiente',
    ...(note ? { note } : {}),
  };
}

@Controller('services')
@UseGuards(AuthGuard)
export class ServicesController {
  @Get('readings')
  async readings(@Req() request: AuthedRequest) {
    const codes = await getPropertyCodes(request.ownerId);
    if (codes.length === 0) {
      return [];
    }
    const placeholders = codes.map(() => '?').join(', ');
    const rows = await query<ServicioRow[]>(
      `SELECT id_servicio, codigo, fecha, luz_lectura_inicial, luz_lectura_final, luz_consumo,
              agua_lectura_inicial, agua_lectura_final, agua_consumo, monto_pagado, fecha_pago, observaciones
         FROM Servicios
        WHERE codigo IN (${placeholders})
          AND (agua_lectura_final IS NOT NULL OR agua_consumo IS NOT NULL
               OR luz_lectura_final IS NOT NULL OR luz_consumo IS NOT NULL)
        ORDER BY fecha DESC, id_servicio DESC`,
      codes,
    );

    const readings = [];
    for (const row of rows) {
      if (row.agua_lectura_inicial != null || row.agua_lectura_final != null || Number(row.agua_consumo ?? 0) > 0) {
        readings.push(
          mapReading(row, 'water', row.agua_lectura_inicial, row.agua_lectura_final, row.agua_consumo),
        );
      }
      if (row.luz_lectura_inicial != null || row.luz_lectura_final != null || Number(row.luz_consumo ?? 0) > 0) {
        readings.push(mapReading(row, 'electricity', row.luz_lectura_inicial, row.luz_lectura_final, row.luz_consumo));
      }
    }
    return readings;
  }
}
