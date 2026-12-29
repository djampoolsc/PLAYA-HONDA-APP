/* Tipos de las respuestas de la API usadas por el panel web. */

export interface BasicUser {
  id: number;
  firstName: string;
  lastName: string;
}

export interface RoleItem {
  id: number;
  code: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissions: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PermissionItem {
  id: number;
  code: string;
  module: string;
  action: string;
  description: string | null;
}

export interface UserItem {
  id: number;
  firstName: string;
  lastName: string;
  dni: string | null;
  email: string;
  phone: string | null;
  status: string;
  role: { id: number; code: string; name: string };
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
}

export interface NewsItem {
  id: number;
  title: string;
  summary: string;
  content: string;
  imageUrl: string | null;
  category: string;
  authorUserId: number | null;
  author: BasicUser | null;
  status: string;
  isFeatured: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CaseAttachment {
  id: number;
  fileId: number;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface CaseUpdateItem {
  id: number;
  authorUserId: number | null;
  author: BasicUser | null;
  status: string | null;
  message: string;
  createdAt: string;
}

export interface CaseItem {
  id: number;
  userId?: number;
  user?: BasicUser | null;
  reportedByUserId?: number;
  reportedBy?: BasicUser | null;
  propertyLinkId: number | null;
  propertyCode: string | null;
  category?: string;
  type?: string;
  subject?: string;
  title?: string;
  description: string;
  location?: string | null;
  status: string;
  priority?: string;
  occurredAt?: string;
  assignedToUserId?: number | null;
  assignedTo?: BasicUser | null;
  adminResponse?: string | null;
  respondedByUserId?: number | null;
  respondedBy?: BasicUser | null;
  respondedAt?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  updates?: CaseUpdateItem[];
  attachments?: CaseAttachment[];
}

export interface VisitorItem {
  id: number;
  propertyLinkId: number | null;
  propertyCode: string | null;
  registeredByUserId: number;
  validatedByUserId: number | null;
  fullName: string;
  documentType: string | null;
  documentNumber: string | null;
  visitDate: string;
  estimatedEntryAt: string | null;
  estimatedExitAt: string | null;
  guestsCount: number;
  observations: string | null;
  authorizationCode: string;
  status: string;
  checkedInAt: string | null;
  checkedOutAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PropertySummary {
  codigo: string;
  manzana: string;
  lote: string;
  departamento: number;
  partida: string;
  address: string;
  cuotaSoles: number;
  cuotaInternet: number;
  status: string;
  statusDetail: string;
  propietario: {
    idPropietario: number;
    nombreCompleto: string;
    documento: string;
  };
}

export interface PropertyDetail extends PropertySummary {
  vinculo?: {
    id: number;
    status: string;
    verificationMethod: string;
    reviewedAt: string | null;
  };
}

export interface PropertyOwner {
  linkId: number;
  userId: number;
  firstName: string;
  lastName: string;
  email: string;
  dni: string | null;
  status: string;
  verificationMethod: string;
  reviewedAt: string | null;
  reviewedByUserId: number | null;
}

export interface AuthorizedOwners {
  propertyCode: string;
  property: PropertySummary;
  owners: PropertyOwner[];
}

export interface PropertyLinkItem {
  id: number;
  userId: number;
  propertyCode: string;
  originalOwnerId: number | null;
  status: string;
  verificationMethod: string;
  reviewedByUserId: number | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
  user: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    dni: string | null;
    status: string;
  };
  property: PropertySummary | null;
}

export interface ReceiptItem {
  id: string;
  number: string;
  concept: string;
  period: string;
  issuedAt: string;
  dueAt: string;
  amount: number;
  currency: string;
  status: string;
  paidAt: string | null;
  propertyCode: string;
  type: string;
  observation: string | null;
  paidAmount: number | null;
}

export interface ServiceReadingItem {
  id: string;
  source: 'app' | 'original';
  readingId: number | null;
  propertyCode: string;
  readingDate: string;
  electricityReading: number | null;
  waterReading: number | null;
  electricityConsumption: number | null;
  waterConsumption: number | null;
  notes: string | null;
  recordedByUserId: number | null;
  recordedBy: BasicUser | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface AuditLogItem {
  id: number;
  userId: number | null;
  user: { id: number; firstName: string; lastName: string; email: string } | null;
  action: string;
  module: string;
  entityType: string | null;
  entityId: number | null;
  description: string;
  metadata: Record<string, unknown> | null;
  ipAddress: string | null;
  userAgent: string | null;
  requestId: string | null;
  createdAt: string;
}

export interface NotificationResult {
  notification: {
    id: number;
    userId: number;
    title: string;
    body: string;
    type: string;
    isRead: boolean;
    createdAt: string;
  };
  deliveries: { total: number; sent: number; failed: number; skipped: number };
}
