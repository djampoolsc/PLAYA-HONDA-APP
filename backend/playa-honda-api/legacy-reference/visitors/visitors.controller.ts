import { BadRequestException, Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';

import { AuthGuard } from '../auth/auth.guard.js';
import type { AuthedRequest } from '../auth/auth.guard.js';
import { getPropertyCodes } from '../auth/owners.js';
import { query } from '../database.js';
import { toDateKey, toTimeKey } from '../format.js';

interface VisitanteRow {
  id_visitante: number;
  id_propietario: number | null;
  tipo: string | null;
  invitado: string | null;
  dni: string | null;
  automovil: string | null;
  fecha_ingreso: string | null;
  fecha_salida: string | null;
  estado: string | null;
  fe_creacion: string | null;
}

interface CreateVisitorBody {
  fullName?: string;
  document?: string;
  notes?: string;
}

function mapVisitor(row: VisitanteRow, propertyNumber: string) {
  const entered = row.fecha_ingreso != null;
  const exited = row.fecha_salida != null;
  const status = exited ? 'finalizado' : entered ? 'autorizado' : 'pendiente';
  const visitDate = toDateKey(row.fecha_ingreso ?? row.fe_creacion);
  const notes = [
    row.tipo ? `Tipo: ${row.tipo}` : '',
    row.automovil?.trim() ? `Vehículo: ${row.automovil.trim()}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return {
    id: String(row.id_visitante),
    fullName: (row.invitado ?? '').trim(),
    document: (row.dni ?? '').trim(),
    visitDate,
    entryTime: toTimeKey(row.fecha_ingreso),
    exitTime: toTimeKey(row.fecha_salida),
    guests: 1,
    ...(notes ? { notes } : {}),
    status,
    qrCode: `PH-VIS-${String(row.id_visitante).padStart(6, '0')}`,
    propertyNumber,
    createdAt: row.fe_creacion ?? '',
  };
}

@Controller('visitors')
@UseGuards(AuthGuard)
export class VisitorsController {
  @Get()
  async list(@Req() request: AuthedRequest) {
    const propertyNumber = (await getPropertyCodes(request.ownerId))[0] ?? '';
    const rows = await query<VisitanteRow[]>(
      `SELECT id_visitante, id_propietario, tipo, invitado, dni, automovil, fecha_ingreso, fecha_salida, estado, fe_creacion
         FROM visitantes
        WHERE id_propietario = ?
          AND estado = 'activo'
        ORDER BY fe_creacion DESC, id_visitante DESC`,
      [request.ownerId],
    );
    return rows.map((row) => mapVisitor(row, propertyNumber));
  }

  @Post()
  async create(@Req() request: AuthedRequest, @Body() body: CreateVisitorBody) {
    const fullName = String(body.fullName ?? '').trim();
    const document = String(body.document ?? '').trim();
    const notes = String(body.notes ?? '').trim();

    if (!fullName) {
      throw new BadRequestException('Ingresa el nombre completo del invitado.');
    }

    const result = await query<{ insertId: number }>(
      `INSERT INTO visitantes (id_propietario, tipo, invitado, dni, automovil, estado, fe_creacion)
       VALUES (?, 'invitado', ?, ?, ?, 'activo', NOW())`,
      [request.ownerId, fullName.slice(0, 50), document.slice(0, 20), notes.slice(0, 50)],
    );
    const insertId = result.insertId;
    const rows = await query<VisitanteRow[]>(
      `SELECT id_visitante, id_propietario, tipo, invitado, dni, automovil, fecha_ingreso, fecha_salida, estado, fe_creacion
         FROM visitantes WHERE id_visitante = ? LIMIT 1`,
      [insertId],
    );
    const propertyNumber = (await getPropertyCodes(request.ownerId))[0] ?? '';
    return mapVisitor(rows[0], propertyNumber);
  }
}
