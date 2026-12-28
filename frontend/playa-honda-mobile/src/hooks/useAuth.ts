import { useContext } from 'react';

import { AuthContext } from '../contexts/authContext';
import type { AuthContextValue } from '../contexts/authContext';

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider.');
  }
  return context;
}
