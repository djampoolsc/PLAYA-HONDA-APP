import type { AuditLog } from '../../database/app/entities/audit-log.entity.js';
import type { AuditLogDto } from './audit.types.js';

export function toAuditLogDto(entry: AuditLog): AuditLogDto {
  return {
    id: entry.id,
    userId: entry.userId,
    user: entry.user
      ? {
          id: entry.user.id,
          firstName: entry.user.firstName,
          lastName: entry.user.lastName,
          email: entry.user.email,
        }
      : null,
    action: entry.action,
    module: entry.module,
    entityType: entry.entityType,
    entityId: entry.entityId,
    description: entry.description,
    metadata: entry.metadata,
    ipAddress: entry.ipAddress,
    userAgent: entry.userAgent,
    requestId: entry.requestId,
    createdAt: entry.createdAt,
  };
}
