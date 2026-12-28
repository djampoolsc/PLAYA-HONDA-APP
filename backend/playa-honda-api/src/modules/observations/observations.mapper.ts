import type { Observation } from '../../database/app/entities/observation.entity.js';
import { toBasicUserDto } from '../cases/cases.mappers.js';
import type { CaseAttachmentDto } from '../cases/cases.types.js';
import type { ObservationDto, ObservationUpdateDto } from './observations.types.js';

export function toObservationDto(
  observation: Observation,
  updates: ObservationUpdateDto[],
  attachments: CaseAttachmentDto[],
): ObservationDto {
  return {
    id: observation.id,
    userId: observation.userId,
    user: toBasicUserDto(observation.user),
    propertyLinkId: observation.propertyLinkId,
    propertyCode: observation.propertyLink?.originalPropertyCode ?? null,
    category: observation.category,
    description: observation.description,
    location: observation.location,
    status: observation.status,
    createdAt: observation.createdAt,
    updatedAt: observation.updatedAt,
    attachments,
    updates,
  };
}
