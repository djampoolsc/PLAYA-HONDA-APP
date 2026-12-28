import type { ComplaintStatus } from '../../database/app/entities/enums.js';
import type {
  BasicUserDto,
  CaseAttachmentDto,
  FollowUpDto,
} from '../cases/cases.types.js';

export type ComplaintUpdateDto = FollowUpDto<ComplaintStatus>;

export interface ComplaintDto {
  id: number;
  userId: number;
  user: BasicUserDto | null;
  propertyLinkId: number | null;
  propertyCode: string | null;
  category: string;
  subject: string;
  description: string;
  status: ComplaintStatus;
  assignedToUserId: number | null;
  assignedTo: BasicUserDto | null;
  adminResponse: string | null;
  respondedByUserId: number | null;
  respondedBy: BasicUserDto | null;
  respondedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  attachments: CaseAttachmentDto[];
  updates: ComplaintUpdateDto[];
}
