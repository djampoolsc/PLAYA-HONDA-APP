import type {
  PropertyLinkStatus,
  PropertyVerificationMethod,
  UserStatus,
} from '../../database/app/entities/enums.js';

export interface PropertyOwnerSummaryDto {
  idPropietario: number;
  nombreCompleto: string;
  documento: string;
}

export interface PropertySummaryDto {
  codigo: string;
  manzana: string;
  lote: string;
  departamento: number;
  partida: string;
  address: string;
  cuotaSoles: number;
  cuotaInternet: number;
  status: 'Activa' | 'Inactiva';
  statusDetail: string;
  propietario: PropertyOwnerSummaryDto;
}

export interface PropertyDetailDto extends PropertySummaryDto {
  vinculo?: {
    id: number;
    status: PropertyLinkStatus;
    verificationMethod: PropertyVerificationMethod;
    reviewedAt: Date | null;
  };
}

export interface PropertyLinkUserDto {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  dni: string | null;
  status: UserStatus;
}

export interface PropertyLinkDto {
  id: number;
  userId: number;
  propertyCode: string;
  originalOwnerId: number;
  status: PropertyLinkStatus;
  verificationMethod: PropertyVerificationMethod;
  reviewedByUserId: number | null;
  reviewedAt: Date | null;
  rejectionReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  user: PropertyLinkUserDto;
  property: PropertySummaryDto | null;
}

export interface AuthorizedOwnerDto {
  linkId: number;
  userId: number;
  firstName: string;
  lastName: string;
  email: string;
  dni: string | null;
  status: UserStatus;
  verificationMethod: PropertyVerificationMethod;
  reviewedAt: Date | null;
  reviewedByUserId: number | null;
}

export interface AuthorizedOwnersDto {
  propertyCode: string;
  property: PropertySummaryDto;
  owners: AuthorizedOwnerDto[];
}
