import { AuditLog } from './audit-log.entity.js';
import { ComplaintUpdate } from './complaint-update.entity.js';
import { Complaint } from './complaint.entity.js';
import { Device } from './device.entity.js';
import { IncidentUpdate } from './incident-update.entity.js';
import { Incident } from './incident.entity.js';
import { News } from './news.entity.js';
import { NotificationDelivery } from './notification-delivery.entity.js';
import { Notification } from './notification.entity.js';
import { ObservationUpdate } from './observation-update.entity.js';
import { Observation } from './observation.entity.js';
import { PasswordResetToken } from './password-reset-token.entity.js';
import { Permission } from './permission.entity.js';
import { PropertyLink } from './property-link.entity.js';
import { RolePermission } from './role-permission.entity.js';
import { Role } from './role.entity.js';
import { Session } from './session.entity.js';
import { Suggestion } from './suggestion.entity.js';
import { UploadAttachment } from './upload-attachment.entity.js';
import { Upload } from './upload.entity.js';
import { User } from './user.entity.js';
import { Visitor } from './visitor.entity.js';

/** Todas las entidades de appConnection (playa_honda_app). */
export const APP_ENTITIES = [
  AuditLog,
  Complaint,
  ComplaintUpdate,
  Device,
  Incident,
  IncidentUpdate,
  News,
  Notification,
  NotificationDelivery,
  Observation,
  ObservationUpdate,
  PasswordResetToken,
  Permission,
  PropertyLink,
  Role,
  RolePermission,
  Session,
  Suggestion,
  Upload,
  UploadAttachment,
  User,
  Visitor,
] as const;
