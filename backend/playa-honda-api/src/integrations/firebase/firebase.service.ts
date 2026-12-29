import { Injectable, Logger } from '@nestjs/common';
import type { OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Messaging } from 'firebase-admin/messaging';

import { getFirebaseConfig } from './firebase.config.js';

export interface FirebaseStatus {
  enabled: boolean;
  configured: boolean;
}

export interface PushMessage {
  title: string;
  body: string;
  data?: Record<string, string>;
}

export type PushSendStatus = 'SENT' | 'FAILED' | 'SKIPPED';

export interface PushSendResult {
  status: PushSendStatus;
  errorMessage?: string;
}

interface ServiceAccount {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

const MAX_ERROR_LENGTH = 500;

function parseServiceAccount(value: string): ServiceAccount | null {
  try {
    const parsed = JSON.parse(Buffer.from(value, 'base64').toString('utf8')) as {
      project_id?: unknown;
      client_email?: unknown;
      private_key?: unknown;
    };
    if (
      typeof parsed.project_id !== 'string' ||
      typeof parsed.client_email !== 'string' ||
      typeof parsed.private_key !== 'string'
    ) {
      return null;
    }
    return {
      projectId: parsed.project_id,
      clientEmail: parsed.client_email,
      privateKey: parsed.private_key.replace(/\\n/g, '\n'),
    };
  } catch {
    return null;
  }
}

/**
 * Cliente de Firebase Cloud Messaging. Si Firebase no está habilitado o
 * faltan credenciales, los envíos se marcan como SKIPPED y la API sigue
 * funcionando con normalidad.
 */
@Injectable()
export class FirebaseService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseService.name);
  private messaging: Messaging | null = null;
  private initializing: Promise<Messaging | null> | null = null;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit(): void {
    const status = this.getStatus();
    if (!status.enabled) {
      this.logger.log('Firebase está deshabilitado; las notificaciones push no se enviarán.');
      return;
    }
    if (!status.configured) {
      this.logger.warn(
        'Firebase está habilitado pero faltan credenciales; las notificaciones push no se enviarán.',
      );
      return;
    }
    this.logger.log('Firebase está habilitado; las notificaciones push se enviarán con FCM.');
  }

  getStatus(): FirebaseStatus {
    const config = getFirebaseConfig(this.configService);
    const serviceAccount = config.serviceAccountJsonBase64
      ? parseServiceAccount(config.serviceAccountJsonBase64)
      : null;
    const configured = Boolean(
      serviceAccount || (config.projectId && config.clientEmail && config.privateKey),
    );
    return { enabled: config.enabled, configured: config.enabled && configured };
  }

  /** Envía un mensaje a varios tokens y devuelve el resultado por token. */
  async sendToTokens(
    tokens: readonly string[],
    message: PushMessage,
  ): Promise<Map<string, PushSendResult>> {
    const results = new Map<string, PushSendResult>();
    if (tokens.length === 0) {
      return results;
    }

    const status = this.getStatus();
    if (!status.enabled || !status.configured) {
      const reason = status.enabled
        ? 'Firebase habilitado sin credenciales.'
        : 'Firebase deshabilitado.';
      for (const token of tokens) {
        results.set(token, { status: 'SKIPPED', errorMessage: reason });
      }
      return results;
    }

    const messaging = await this.getMessaging();
    if (!messaging) {
      for (const token of tokens) {
        results.set(token, {
          status: 'FAILED',
          errorMessage: 'No se pudo inicializar Firebase.',
        });
      }
      return results;
    }

    try {
      const response = await messaging.sendEachForMulticast({
        tokens: [...tokens],
        notification: { title: message.title, body: message.body },
        data: message.data,
      });
      response.responses.forEach((item, index) => {
        const token = tokens[index];
        if (token === undefined) {
          return;
        }
        if (item.success) {
          results.set(token, { status: 'SENT' });
        } else {
          const text = item.error?.message ?? 'Error desconocido de FCM.';
          results.set(token, {
            status: 'FAILED',
            errorMessage: text.slice(0, MAX_ERROR_LENGTH),
          });
        }
      });
    } catch (error) {
      const text = error instanceof Error ? error.message : String(error);
      this.logger.error('Fallo al enviar notificaciones push', {
        error: text.slice(0, MAX_ERROR_LENGTH),
      });
      for (const token of tokens) {
        if (!results.has(token)) {
          results.set(token, {
            status: 'FAILED',
            errorMessage: text.slice(0, MAX_ERROR_LENGTH),
          });
        }
      }
    }

    return results;
  }

  private async getMessaging(): Promise<Messaging | null> {
    if (this.messaging) {
      return this.messaging;
    }
    if (!this.initializing) {
      this.initializing = this.initializeMessaging();
    }
    return this.initializing;
  }

  private async initializeMessaging(): Promise<Messaging | null> {
    try {
      const config = getFirebaseConfig(this.configService);
      const { cert, getApps, initializeApp } = await import('firebase-admin/app');
      const { getMessaging } = await import('firebase-admin/messaging');
      const existingApps = getApps();
      const serviceAccount = config.serviceAccountJsonBase64
        ? parseServiceAccount(config.serviceAccountJsonBase64)
        : null;
      const app =
        existingApps.length > 0
          ? existingApps[0]
          : initializeApp({
              credential: cert(
                serviceAccount ?? {
                  projectId: config.projectId,
                  clientEmail: config.clientEmail,
                  privateKey: config.privateKey,
                },
              ),
            });
      if (!app) {
        return null;
      }
      this.messaging = getMessaging(app);
      return this.messaging;
    } catch (error) {
      this.initializing = null;
      this.logger.error('No se pudo inicializar Firebase Cloud Messaging', {
        error: error instanceof Error ? error.message : String(error),
      });
      return null;
    }
  }
}
