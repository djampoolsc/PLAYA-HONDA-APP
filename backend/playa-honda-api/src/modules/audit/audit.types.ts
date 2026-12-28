export interface AuditUserDto {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
}

export interface AuditLogDto {
  id: number;
  userId: number | null;
  user: AuditUserDto | null;
  action: string;
  module: string;
  entityType: string | null;
  entityId: number | null;
  description: string | null;
  metadata: Record<string, unknown> | null;
  ipAddress: string | null;
  userAgent: string | null;
  requestId: string | null;
  createdAt: Date;
}
