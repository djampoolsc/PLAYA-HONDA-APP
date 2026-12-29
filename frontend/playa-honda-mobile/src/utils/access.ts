import type { User } from '../types/auth';

/** Lista de permisos del rol propietario/residente (coincide con el backend). */
export const RESIDENT_PERMISSIONS = [
  'properties.read',
  'receipts.read',
  'services.read',
  'visitors.read',
  'visitors.create',
  'news.read',
  'complaints.read',
  'complaints.create',
  'observations.read',
  'observations.create',
  'suggestions.read',
  'suggestions.create',
  'incidents.read',
  'incidents.create',
  'uploads.create',
];

export function hasPermission(user: User | null, permission: string): boolean {
  return Boolean(user?.permissions?.includes(permission));
}

/** Personal de lecturas: solo usa el escáner de medidores. */
export function isReadingStaff(user: User | null): boolean {
  return user?.roleCode === 'STAFF';
}

/** Registrar lecturas requiere el permiso services.record (no lo tienen los propietarios). */
export function canRecordReadings(user: User | null): boolean {
  return hasPermission(user, 'services.record');
}
