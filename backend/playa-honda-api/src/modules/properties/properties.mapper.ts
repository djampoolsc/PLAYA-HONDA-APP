import type { PropertyLink } from '../../database/app/entities/property-link.entity.js';
import type { OriginalPropertyRecord } from '../../integrations/original-database/original-database.types.js';
import type {
  PropertyDetailDto,
  PropertyLinkDto,
  PropertyLinkUserDto,
  PropertySummaryDto,
} from './properties.types.js';

/** Construye la dirección legible con los datos de la intranet. */
export function buildPropertyAddress(property: OriginalPropertyRecord): string {
  const block = property.block ?? '';
  const lot = property.lot !== null ? String(property.lot) : '';
  const unit = property.unit ?? 0;
  const parts = [
    block ? `Manzana ${block}, Lote ${lot}` : `Propiedad ${property.propertyCode}`.trim(),
    unit > 0 ? `Dpto. ${unit}` : '',
    'Condominio Playa La Honda, Cerro Azul, Km 124.6',
  ].filter(Boolean);

  return parts.join(' · ');
}

export function toPropertySummary(property: OriginalPropertyRecord): PropertySummaryDto {
  const active = property.owner.status === 'activo';
  return {
    codigo: property.propertyCode,
    manzana: property.block ?? '',
    lote: property.lot !== null ? String(property.lot) : '',
    departamento: property.unit ?? 0,
    partida: property.registryNumber ?? '',
    address: buildPropertyAddress(property),
    cuotaSoles: property.maintenanceFeeSoles,
    cuotaInternet: property.internetFee,
    status: active ? 'Activa' : 'Inactiva',
    statusDetail: active
      ? 'Propiedad habilitada en el portal de propietarios'
      : 'Consulta con la administración para habilitar tu propiedad',
    propietario: {
      idPropietario: property.ownerId,
      nombreCompleto: property.owner.fullName ?? '',
      documento: property.owner.document ?? '',
    },
  };
}

export function toPropertyDetail(
  property: OriginalPropertyRecord,
  link?: Pick<
    PropertyLink,
    'id' | 'status' | 'verificationMethod' | 'reviewedAt'
  > | null,
): PropertyDetailDto {
  return {
    ...toPropertySummary(property),
    ...(link
      ? {
          vinculo: {
            id: link.id,
            status: link.status,
            verificationMethod: link.verificationMethod,
            reviewedAt: link.reviewedAt,
          },
        }
      : {}),
  };
}

export function toLinkUserDto(user: {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  dni: string | null;
  status: PropertyLinkUserDto['status'];
}): PropertyLinkUserDto {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    dni: user.dni,
    status: user.status,
  };
}

export function toPropertyLinkDto(
  link: PropertyLink,
  property: PropertySummaryDto | null,
): PropertyLinkDto {
  return {
    id: link.id,
    userId: link.userId,
    propertyCode: link.originalPropertyCode,
    originalOwnerId: link.originalOwnerId,
    status: link.status,
    verificationMethod: link.verificationMethod,
    reviewedByUserId: link.reviewedByUserId,
    reviewedAt: link.reviewedAt,
    rejectionReason: link.rejectionReason,
    createdAt: link.createdAt,
    updatedAt: link.updatedAt,
    user: toLinkUserDto(link.user),
    property,
  };
}
