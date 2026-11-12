import { useMutation } from '@tanstack/react-query';

import type { ApiError } from '@/api/client';

import type { ChangePasswordRequest, LoginRequest, Session } from '../types';

/*
 * CB-3.1 chỉ dựng UI: đăng nhập là GIẢ LẬP, không gọi mạng.
 * Task 1.10 thay loginMock bằng `http.post('/auth/login', body)` và quản lý token qua Rust.
 * Quy ước giả lập để thử đủ trạng thái màn hình:
 *   - mật khẩu "sai" → AUTH_INVALID
 *   - tên "locked", "disabled", "admin", "rate", "offline" → lỗi tương ứng
 *   - tên "instructor", "manager" → vai trò tương ứng; còn lại → Trainee
 *   - tên "first-login" → cần đổi mật khẩu lần đầu ở P-01
 * Mật khẩu demo được giữ trong bộ nhớ đến khi tải lại ứng dụng.
 */
const DELAY_MS = 900;
const mockAccounts = new Map<string, { password: string; mustChangePassword: boolean }>();

function loginMock({ username, password }: LoginRequest): Promise<Session> {
  return new Promise((resolve, reject) => {
    window.setTimeout(() => {
      const normalized = username.toLowerCase();
      const account = mockAccounts.get(normalized);
      if (normalized === 'offline') {
        reject(new Error('Network unavailable'));
        return;
      }
      if (password === 'sai' || (account && account.password !== password)) {
        reject({
          code: 'AUTH_INVALID',
          message: 'Sai tên đăng nhập hoặc mật khẩu',
          details: [],
        } satisfies ApiError);
        return;
      }
      if (normalized === 'locked') {
        reject({
          code: 'AUTH_ACCOUNT_LOCKED',
          message: 'Account locked',
          details: [],
          lockedUntil: new Date(Date.now() + 15 * 60_000).toISOString(),
        } satisfies ApiError);
        return;
      }
      if (normalized === 'disabled') {
        reject({
          code: 'AUTH_ACCOUNT_DISABLED',
          message: 'Account disabled',
          details: [],
        } satisfies ApiError);
        return;
      }
      if (normalized === 'admin') {
        reject({
          code: 'AUTH_ROLE_NOT_ALLOWED',
          message: 'Role not allowed',
          details: [],
        } satisfies ApiError);
        return;
      }
      if (normalized === 'rate') {
        reject({
          code: 'RATE_LIMITED',
          message: 'Too many attempts',
          details: [],
        } satisfies ApiError);
        return;
      }

      const role =
        normalized === 'instructor'
          ? 'Instructor'
          : normalized === 'manager'
            ? 'Training Manager'
            : 'Trainee';
      const mustChangePassword = account?.mustChangePassword ?? normalized === 'first-login';
      mockAccounts.set(normalized, { password, mustChangePassword });
      resolve({
        user: {
          id: `${role === 'Trainee' ? 'tr' : role === 'Instructor' ? 'in' : 'tm'}-0001`,
          username,
          fullName:
            role === 'Trainee' ? 'Nguyễn Văn An' : role === 'Instructor' ? 'Trần Minh Bình' : 'Lê Thu Hà',
          email: `${encodeURIComponent(normalized)}@agvs.example`,
          role,
          classNames: role === 'Trainee' ? ['K18-01', 'K18-02'] : [],
          mustChangePassword,
        },
      });
    }, DELAY_MS);
  });
}

export function useLogin() {
  return useMutation({ mutationFn: loginMock, gcTime: 0 });
}

async function changePasswordMock({ username, currentPassword, newPassword }: ChangePasswordRequest) {
  await new Promise((resolve) => window.setTimeout(resolve, DELAY_MS));

  const normalized = username.toLowerCase();
  if (mockAccounts.get(normalized)?.password !== currentPassword) {
    throw {
      code: 'AUTH_INVALID',
      message: 'Mật khẩu hiện tại không đúng',
      details: [],
    } satisfies ApiError;
  }

  mockAccounts.set(normalized, { password: newPassword, mustChangePassword: false });
}

export function useChangePassword() {
  return useMutation({ mutationFn: changePasswordMock, gcTime: 0 });
}
