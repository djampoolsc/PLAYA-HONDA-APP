import { registerAs } from '@nestjs/config';
import type { ConfigService } from '@nestjs/config';

export interface FirebaseConfig {
  enabled: boolean;
  projectId: string;
  clientEmail: string;
  privateKey: string;
  serviceAccountJsonBase64: string;
}

function toBoolean(value: string | undefined): boolean {
  return ['true', '1', 'yes', 'si', 'sí'].includes((value ?? '').trim().toLowerCase());
}

/**
 * Configuración de Firebase Cloud Messaging.
 * Sin credenciales la API funciona igual y las notificaciones push quedan desactivadas.
 */
export const firebaseConfig = registerAs(
  'firebase',
  (): FirebaseConfig => ({
    enabled: toBoolean(process.env.FIREBASE_ENABLED),
    projectId: (process.env.FIREBASE_PROJECT_ID ?? '').trim(),
    clientEmail: (process.env.FIREBASE_CLIENT_EMAIL ?? '').trim(),
    privateKey: (process.env.FIREBASE_PRIVATE_KEY ?? '').replace(/\\n/g, '\n').trim(),
    serviceAccountJsonBase64: (process.env.FIREBASE_SERVICE_ACCOUNT_JSON_BASE64 ?? '').trim(),
  }),
);

export function getFirebaseConfig(configService: ConfigService): FirebaseConfig {
  return configService.getOrThrow<FirebaseConfig>('firebase');
}
