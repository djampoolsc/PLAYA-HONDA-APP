import type { ObservationStatus } from '../../database/app/entities/enums.js';
import type {
  BasicUserDto,
  CaseAttachmentDto,
  FollowUpDto,
} from '../cases/cases.types.js';

export type ObservationUpdateDto = FollowUpDto<ObservationStatus>;

export interface ObservationDto {
  id: number;
  userId: number;
  user: BasicUserDto | null;
  propertyLinkId: number | null;
  propertyCode: string | null;
  category: string;
  description: string;
  location: string | null;
  status: ObservationStatus;
  createdAt: Date;
  updatedAt: Date;
  attachments: CaseAttachmentDto[];
  updates: ObservationUpdateDto[];
}
