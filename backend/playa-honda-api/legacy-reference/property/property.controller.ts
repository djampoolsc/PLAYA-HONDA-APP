import { Controller, Get, NotFoundException, Req, UseGuards } from '@nestjs/common';

import { AuthGuard } from '../auth/auth.guard.js';
import type { AuthedRequest } from '../auth/auth.guard.js';
import { findOwnerById } from '../auth/owners.js';

@Controller('property')
@UseGuards(AuthGuard)
export class PropertyController {
  @Get('me')
  async me(@Req() request: AuthedRequest) {
    const owner = await findOwnerById(request.ownerId);
    if (!owner) {
      throw new NotFoundException('No se encontró información de tu propiedad.');
    }
    const manzana = owner.manzana ?? '';
    const lote = owner.lote != null ? String(owner.lote) : '';
    const departamento = Number(owner.departamento ?? 0);
    const active = (owner.estado ?? '').trim().toLowerCase() === 'activo';
    const addressParts = [
      manzana ? `Manzana ${manzana}, Lote ${lote}` : `Propiedad ${owner.codigo ?? ''}`.trim(),
      departamento > 0 ? `Dpto. ${departamento}` : '',
      'Condominio Playa La Honda, Cerro Azul, Km 124.6',
    ].filter(Boolean);

    return {
      codigo: owner.codigo ?? '',
      manzana,
      lote,
      departamento,
      partida: owner.partida ?? '',
      address: addressParts.join(' · '),
      cuotaSoles: Number(owner.cuota_soles ?? 0),
      cuotaInternet: Number(owner.cuota_internet ?? 0),
      status: active ? 'Activa' : 'Inactiva',
      statusDetail: active
        ? 'Propiedad habilitada en el portal de propietarios'
        : 'Consulta con la administración para habilitar tu propiedad',
    };
  }
}
