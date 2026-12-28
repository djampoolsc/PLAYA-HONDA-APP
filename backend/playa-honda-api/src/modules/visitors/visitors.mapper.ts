import type { Visitor } from '../../database/app/entities/visitor.entity.js';
import type { VisitorDto } from './visitors.types.js';

/** Convierte la entidad Visitor en la respuesta pública de la API. */
export function toVisitorDto(visitor: Visitor): VisitorDto {
  return {
    id: visitor.id,
    propertyLinkId: visitor.propertyLinkId,
    propertyCode: visitor.propertyLink?.originalPropertyCode ?? null,
    registeredByUserId: visitor.registeredByUserId,
    validatedByUserId: visitor.validatedByUserId,
    fullName: visitor.fullName,
    documentType: visitor.documentType,
    documentNumber: visitor.documentNumber,
    visitDate: String(visitor.visitDate).slice(0, 10),
    estimatedEntryAt: visitor.estimatedEntryAt,
    estimatedExitAt: visitor.estimatedExitAt,
    guestsCount: visitor.guestsCount,
    observations: visitor.observations,
    authorizationCode: visitor.authorizationCode,
    status: visitor.status,
    checkedInAt: visitor.checkedInAt,
    checkedOutAt: visitor.checkedOutAt,
    cancelledAt: visitor.cancelledAt,
    createdAt: visitor.createdAt,
    updatedAt: visitor.updatedAt,
  };
}
