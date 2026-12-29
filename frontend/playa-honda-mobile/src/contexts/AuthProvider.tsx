import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';

import { authService } from '../services/api/auth.service';
import { notificationsService } from '../services/api/notifications.service';
import {
  persistStoredSession,
  readStoredSession,
} from '../services/api/session-storage';
import type { AuthSession, LoginCredentials, RegisterPayload } from '../types/auth';

import { AuthContext } from './authContext';
import type { AuthContextValue } from './authContext';

interface AuthProviderProps {
  children: ReactNode;
}

async function setupPushNotifications(): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    return;
  }
  try {
    const permission = await PushNotifications.requestPermissions();
    if (permission.receive !== 'granted') {
      return;
    }
    await PushNotifications.removeAllListeners();
    await PushNotifications.addListener('registration', async ({ value }) => {
      const info = await App.getInfo();
      await notificationsService.registerDevice(value, info.version);
    });
    await PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => {
      const link = notification.data?.link;
      if (typeof link === 'string' && link.startsWith('/')) {
        window.location.href = link;
      }
    });
    await PushNotifications.register();
  } catch (error) {
    console.error('No se pudo configurar notificaciones push.', error);
  }
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    readStoredSession()
      .then((stored) => {
        if (active) setSession(stored);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (session) {
      void setupPushNotifications();
    }
  }, [session]);

  const login = useCallback(async (credentials: LoginCredentials) => {
    const nextSession = await authService.login(credentials);
    await persistStoredSession(nextSession);
    setSession(nextSession);
    await setupPushNotifications();
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    await authService.register(payload);
  }, []);

  const logout = useCallback(async () => {
    if (session?.refreshToken) {
      await authService.logout(session.refreshToken);
    }
    await persistStoredSession(null);
    setSession(null);
  }, [session]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      isAuthenticated: session !== null,
      loading,
      login,
      register,
      logout,
    }),
    [session, loading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
