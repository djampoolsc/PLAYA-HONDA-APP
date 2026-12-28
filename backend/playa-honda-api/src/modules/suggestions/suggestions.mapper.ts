import type { Suggestion } from '../../database/app/entities/suggestion.entity.js';
import { toBasicUserDto } from '../cases/cases.mappers.js';
import type { CaseAttachmentDto } from '../cases/cases.types.js';
import type { SuggestionDto } from './suggestions.types.js';

export function toSuggestionDto(
  suggestion: Suggestion,
  attachments: CaseAttachmentDto[],
): SuggestionDto {
  return {
    id: suggestion.id,
    userId: suggestion.userId,
    user: toBasicUserDto(suggestion.user),
    propertyLinkId: suggestion.propertyLinkId,
    propertyCode: suggestion.propertyLink?.originalPropertyCode ?? null,
    category: suggestion.category,
    subject: suggestion.subject,
    description: suggestion.description,
    status: suggestion.status,
    adminResponse: suggestion.adminResponse,
    respondedByUserId: suggestion.respondedByUserId,
    respondedBy: toBasicUserDto(suggestion.respondedBy),
    respondedAt: suggestion.respondedAt,
    createdAt: suggestion.createdAt,
    updatedAt: suggestion.updatedAt,
    attachments,
  };
}
