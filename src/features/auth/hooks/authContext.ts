import { createContext, useContext } from 'react';

import type { LoginRequest, PasswordChange, Session } from '../types';

export interface AuthState {
  session: Session | null;
  restoring: boolean;
  login: (request: LoginRequest) => Promise<void>;
  changePassword: (request: PasswordChange) => Promise<void>;
  logout: () => void;
  loggingOut: boolean;
}

export const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth phải nằm trong <AuthProvider>');
  return ctx;
}
