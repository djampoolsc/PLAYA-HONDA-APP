import type {
  IncidentPriority,
  IncidentStatus,
} from '../../database/app/entities/enums.js';
import type {
  BasicUserDto,
  CaseAttachmentDto,
  FollowUpDto,
} from '../cases/cases.types.js';

export type IncidentUpdateDto = FollowUpDto<IncidentStatus>;

export interface IncidentDto {
  id: number;
  reportedByUserId: number;
  reportedBy: BasicUserDto | null;
  propertyLinkId: number | null;
  propertyCode: string | null;
  type: string;
  title: string;
  description: string;
  location: string | null;
  occurredAt: Date;
  priority: IncidentPriority;
  status: IncidentStatus;
  assignedToUserId: number | null;
  assignedTo: BasicUserDto | null;
  resolvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  attachments: CaseAttachmentDto[];
  updates: IncidentUpdateDto[];
}
