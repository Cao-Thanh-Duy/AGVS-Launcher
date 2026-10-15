import { createContext, useContext } from 'react';

import type { Session } from '../types';

export interface AuthState {
  session: Session | null;
  login: (session: Session) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth phải nằm trong <AuthProvider>');
  return ctx;
}
