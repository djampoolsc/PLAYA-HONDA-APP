import type { SuggestionStatus } from '../../database/app/entities/enums.js';
import type { BasicUserDto, CaseAttachmentDto } from '../cases/cases.types.js';

export interface SuggestionDto {
  id: number;
  userId: number;
  user: BasicUserDto | null;
  propertyLinkId: number | null;
  propertyCode: string | null;
  category: string;
  subject: string;
  description: string;
  status: SuggestionStatus;
  adminResponse: string | null;
  respondedByUserId: number | null;
  respondedBy: BasicUserDto | null;
  respondedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  attachments: CaseAttachmentDto[];
}
