/** Enumeraciones compartidas por las entidades de la base de la aplicación. */

export enum UserStatus {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  REJECTED = 'REJECTED',
}

export enum PropertyLinkStatus {
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
  REVOKED = 'REVOKED',
}

export enum PropertyVerificationMethod {
  DOCUMENT_AND_PROPERTY = 'DOCUMENT_AND_PROPERTY',
  ADMIN_REVIEW = 'ADMIN_REVIEW',
}

export enum VisitorStatus {
  PENDING = 'PENDING',
  AUTHORIZED = 'AUTHORIZED',
  REJECTED = 'REJECTED',
  CHECKED_IN = 'CHECKED_IN',
  CHECKED_OUT = 'CHECKED_OUT',
  CANCELLED = 'CANCELLED',
}

export enum NewsCategory {
  COMUNICADOS = 'COMUNICADOS',
  SEGURIDAD = 'SEGURIDAD',
  MANTENIMIENTO = 'MANTENIMIENTO',
  EVENTOS = 'EVENTOS',
  ADMINISTRACION = 'ADMINISTRACION',
  INFORMACION_GENERAL = 'INFORMACION_GENERAL',
}

export enum NewsStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  INACTIVE = 'INACTIVE',
}

export enum ComplaintStatus {
  REGISTERED = 'REGISTERED',
  UNDER_REVIEW = 'UNDER_REVIEW',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

export enum ObservationStatus {
  REGISTERED = 'REGISTERED',
  UNDER_REVIEW = 'UNDER_REVIEW',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

export enum SuggestionStatus {
  REGISTERED = 'REGISTERED',
  UNDER_REVIEW = 'UNDER_REVIEW',
  RESPONDED = 'RESPONDED',
  CLOSED = 'CLOSED',
}

export enum IncidentPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

export enum IncidentStatus {
  REGISTERED = 'REGISTERED',
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

export enum UploadEntityType {
  COMPLAINT = 'COMPLAINT',
  OBSERVATION = 'OBSERVATION',
  SUGGESTION = 'SUGGESTION',
  INCIDENT = 'INCIDENT',
}

export enum DevicePlatform {
  ANDROID = 'ANDROID',
  IOS = 'IOS',
  WEB = 'WEB',
}

export enum NotificationDeliveryStatus {
  PENDING = 'PENDING',
  SENT = 'SENT',
  FAILED = 'FAILED',
  SKIPPED = 'SKIPPED',
}

export enum StorageDriver {
  LOCAL = 'LOCAL',
  S3 = 'S3',
}

export enum ReservationStatus {
  PENDING = 'PENDING',
  AUTHORIZED = 'AUTHORIZED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED',
}

export enum SurveyStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  CLOSED = 'CLOSED',
}

export enum CommonArea {
  PISCINA = 'PISCINA',
  PARRILLAS = 'PARRILLAS',
  TENIS = 'TENIS',
  FRONTON = 'FRONTON',
  SALON = 'SALON',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
}

export enum PaymentProvider {
  MANUAL = 'MANUAL',
  EXTERNAL = 'EXTERNAL',
}
