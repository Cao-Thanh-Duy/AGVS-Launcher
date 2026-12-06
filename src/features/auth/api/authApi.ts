import type { ApiError } from '@/api/client';
import { inTauri, invokeDesktop } from '@/shared/lib/tauri';

import type { LoginRequest, PasswordChange, Session } from '../types';

const desktopRequired: ApiError = {
  code: 'AUTH_DESKTOP_REQUIRED',
  message: 'Mở ứng dụng AGVS Launcher trên Windows để đăng nhập.',
  details: [],
};

export const authApi = {
  login: (request: LoginRequest) =>
    inTauri ? invokeDesktop<Session>('auth_login', { request }) : Promise.reject(desktopRequired),
  restore: () => (inTauri ? invokeDesktop<Session | null>('auth_restore') : Promise.resolve(null)),
  check: () => invokeDesktop<Session | null>('auth_check'),
  changePassword: (request: PasswordChange) => invokeDesktop<Session>('auth_change_password', { request }),
  logout: (confirmed: boolean) => invokeDesktop<void>('auth_logout', { confirmed }),
};
