import type { VisitorStatus } from '../../database/app/entities/enums.js';

export interface VisitorDto {
  id: number;
  propertyLinkId: number | null;
  propertyCode: string | null;
  registeredByUserId: number;
  validatedByUserId: number | null;
  fullName: string;
  documentType: string | null;
  documentNumber: string | null;
  visitDate: string;
  estimatedEntryAt: Date | null;
  estimatedExitAt: Date | null;
  guestsCount: number;
  observations: string | null;
  authorizationCode: string;
  status: VisitorStatus;
  checkedInAt: Date | null;
  checkedOutAt: Date | null;
  cancelledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ValidateQrResult {
  action: 'CHECKED_IN' | 'CHECKED_OUT';
  visitor: VisitorDto;
}
