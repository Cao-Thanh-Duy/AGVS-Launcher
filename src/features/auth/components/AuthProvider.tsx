import { useMemo, useState, type ReactNode } from 'react';

import { AuthContext } from '../hooks/authContext';
import type { Session } from '../types';

/**
 * Giữ phiên đăng nhập trong bộ nhớ (đóng app là mất). Task sau: lưu refresh token qua Rust
 * (Windows Credential Manager), không để token trong localStorage của WebView.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const value = useMemo(() => ({ session, login: setSession, logout: () => setSession(null) }), [session]);
  return <AuthContext value={value}>{children}</AuthContext>;
}
