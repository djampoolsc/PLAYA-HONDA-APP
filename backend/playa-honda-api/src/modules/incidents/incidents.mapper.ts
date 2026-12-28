import type { Incident } from '../../database/app/entities/incident.entity.js';
import { toBasicUserDto } from '../cases/cases.mappers.js';
import type { CaseAttachmentDto } from '../cases/cases.types.js';
import type { IncidentDto, IncidentUpdateDto } from './incidents.types.js';

export function toIncidentDto(
  incident: Incident,
  updates: IncidentUpdateDto[],
  attachments: CaseAttachmentDto[],
): IncidentDto {
  return {
    id: incident.id,
    reportedByUserId: incident.reportedByUserId,
    reportedBy: toBasicUserDto(incident.reportedBy),
    propertyLinkId: incident.propertyLinkId,
    propertyCode: incident.propertyLink?.originalPropertyCode ?? null,
    type: incident.type,
    title: incident.title,
    description: incident.description,
    location: incident.location,
    occurredAt: incident.occurredAt,
    priority: incident.priority,
    status: incident.status,
    assignedToUserId: incident.assignedToUserId,
    assignedTo: toBasicUserDto(incident.assignedTo),
    resolvedAt: incident.resolvedAt,
    createdAt: incident.createdAt,
    updatedAt: incident.updatedAt,
    attachments,
    updates,
  };
}
