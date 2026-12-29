import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  apiRequest,
  canAccessAdmin,
  clearSession,
  loadSession,
  saveSession,
  type LoginResponse,
  type SessionUser,
  type StoredSession,
} from './api';

interface AuthContextValue {
  user: SessionUser | null;
  loading: boolean;
  login: (identifier: string, password: string, otp?: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (...codes: string[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<StoredSession | null>(() => loadSession());
  const [loading, setLoading] = useState<boolean>(() => Boolean(loadSession()));

  // Valida la sesión guardada contra la API y refresca permisos.
  useEffect(() => {
    let active = true;
    if (!session) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const me = await apiRequest<SessionUser>('/users/me');
        if (!active) return;
        if (!canAccessAdmin(me)) {
          clearSession();
          setSession(null);
          return;
        }
        const next: StoredSession = { ...session, user: me };
        saveSession(next);
        setSession(next);
      } catch {
        if (!active) return;
        clearSession();
        setSession(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
    // Solo al montar: la sesión se actualiza con login/logout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onExpired = () => setSession(null);
    window.addEventListener('ph:session-expired', onExpired);
    return () => window.removeEventListener('ph:session-expired', onExpired);
  }, []);

  const login = useCallback(async (identifier: string, password: string, otp?: string) => {
    const data = await apiRequest<LoginResponse>('/auth/login', {
      method: 'POST',
      body: { identifier, password, ...(otp ? { otp } : {}) },
      auth: false,
    });

    if (!canAccessAdmin(data.user)) {
      throw new Error(
        'Esta cuenta no tiene acceso al panel de administración. Usa la app móvil para gestionar tu propiedad.',
      );
    }

    const next: StoredSession = {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      user: data.user,
    };
    saveSession(next);
    setSession(next);
  }, []);

  const logout = useCallback(async () => {
    const current = loadSession();
    if (current) {
      try {
        await apiRequest('/auth/logout', {
          method: 'POST',
          body: { refreshToken: current.refreshToken },
        });
      } catch {
        // La sesión local se limpia aunque la API no responda.
      }
    }
    clearSession();
    setSession(null);
  }, []);

  const hasPermission = useCallback(
    (...codes: string[]) => {
      const permissions = session?.user.permissions ?? [];
      return codes.some((code) => permissions.includes(code));
    },
    [session],
  );

  const value = useMemo<AuthContextValue>(
    () => ({ user: session?.user ?? null, loading, login, logout, hasPermission }),
    [session, loading, login, logout, hasPermission],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider.');
  return ctx;
}
