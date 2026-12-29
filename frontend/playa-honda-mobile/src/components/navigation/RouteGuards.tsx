import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';

import { useAuth } from '../../hooks/useAuth';

interface GuardProps {
  children: ReactNode;
}

/**
 * Protege las rutas privadas. Si no hay sesión activa, redirige a /login.
 * Cuando exista el backend NestJS, la sesión vendrá del token validado.
 */
export const RequireAuth: React.FC<GuardProps> = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return null;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

/**
 * Evita que un usuario con sesión activa vuelva a /login o /register.
 */
export const PublicOnly: React.FC<GuardProps> = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return null;
  }

  if (isAuthenticated) {
    return <Navigate to="/home" replace />;
  }

  return <>{children}</>;
};
