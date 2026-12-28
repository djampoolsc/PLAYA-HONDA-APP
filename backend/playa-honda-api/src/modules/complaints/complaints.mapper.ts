import type { Complaint } from '../../database/app/entities/complaint.entity.js';
import { toBasicUserDto } from '../cases/cases.mappers.js';
import type { CaseAttachmentDto } from '../cases/cases.types.js';
import type { ComplaintDto, ComplaintUpdateDto } from './complaints.types.js';

export function toComplaintDto(
  complaint: Complaint,
  updates: ComplaintUpdateDto[],
  attachments: CaseAttachmentDto[],
): ComplaintDto {
  return {
    id: complaint.id,
    userId: complaint.userId,
    user: toBasicUserDto(complaint.user),
    propertyLinkId: complaint.propertyLinkId,
    propertyCode: complaint.propertyLink?.originalPropertyCode ?? null,
    category: complaint.category,
    subject: complaint.subject,
    description: complaint.description,
    status: complaint.status,
    assignedToUserId: complaint.assignedToUserId,
    assignedTo: toBasicUserDto(complaint.assignedTo),
    adminResponse: complaint.adminResponse,
    respondedByUserId: complaint.respondedByUserId,
    respondedBy: toBasicUserDto(complaint.respondedBy),
    respondedAt: complaint.respondedAt,
    createdAt: complaint.createdAt,
    updatedAt: complaint.updatedAt,
    attachments,
    updates,
  };
}
