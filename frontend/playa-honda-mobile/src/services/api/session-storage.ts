import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';

import type { AuthSession } from '../../types/auth';

export const SESSION_STORAGE_KEY = 'playa-honda.session';

export async function readStoredSession(): Promise<AuthSession | null> {
  try {
    const result = await SecureStoragePlugin.get({ key: SESSION_STORAGE_KEY });
    const parsed = JSON.parse(result.value) as Partial<AuthSession>;
    if (!parsed.token || !parsed.user) {
      return null;
    }
    return {
      token: parsed.token,
      ...(typeof parsed.refreshToken === 'string'
        ? { refreshToken: parsed.refreshToken }
        : {}),
      user: parsed.user,
    };
  } catch {
    return null;
  }
}

export async function persistStoredSession(session: AuthSession | null): Promise<void> {
  try {
    if (session) {
      await SecureStoragePlugin.set({
        key: SESSION_STORAGE_KEY,
        value: JSON.stringify(session),
      });
      return;
    }
    await SecureStoragePlugin.remove({ key: SESSION_STORAGE_KEY });
  } catch {
    // El cierre local sigue siendo válido aunque el almacenamiento seguro falle.
  }
}
