import type { User } from '../../types/auth';

/**
 * Datos de demostración. No son credenciales reales.
 * El backend NestJS reemplazará esta validación más adelante.
 */
export const DEMO_CREDENTIALS = {
  identifier: 'demo@playahonda.com',
  password: 'playahonda',
} as const;

export const DEMO_USER: User = {
  id: 'usr-001',
  firstName: 'Carlos',
  lastName: 'Mendoza Ríos',
  email: DEMO_CREDENTIALS.identifier,
  phone: '+51 987 654 321',
  dni: '45678912',
  propertyNumber: 'PH-128',
};
