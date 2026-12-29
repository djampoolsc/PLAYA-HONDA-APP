import type { User } from '../../types/auth';
import { RESIDENT_PERMISSIONS } from '../../utils/access';

/**
 * Datos de demostración. No son credenciales reales.
 * El backend NestJS reemplazará esta validación más adelante.
 */
export const DEMO_CREDENTIALS = {
  identifier: 'demo@playahonda.com',
  password: 'playahonda',
} as const;

/** Cuenta demo del personal de lecturas (rol STAFF). */
export const DEMO_STAFF_CREDENTIALS = {
  identifier: 'staff@playahonda.test',
  password: 'DemoPass123!',
} as const;

export const DEMO_USER: User = {
  id: 'usr-001',
  firstName: 'Carlos',
  lastName: 'Mendoza Ríos',
  email: DEMO_CREDENTIALS.identifier,
  phone: '+51 987 654 321',
  dni: '45678912',
  propertyNumber: 'PH-128',
  roleCode: 'RESIDENT',
  permissions: RESIDENT_PERMISSIONS,
};

export const DEMO_STAFF_USER: User = {
  id: 'usr-staff-001',
  firstName: 'Personal',
  lastName: 'Demo',
  email: DEMO_STAFF_CREDENTIALS.identifier,
  phone: '900000005',
  dni: '90000005',
  propertyNumber: '',
  roleCode: 'STAFF',
  permissions: ['services.record'],
};
