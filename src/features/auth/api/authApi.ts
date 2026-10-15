import { useMutation } from '@tanstack/react-query';

import type { ApiError } from '@/api/client';

import type { LoginRequest, Session } from '../types';

/*
 * CB-3.1 chỉ dựng UI: đăng nhập là GIẢ LẬP, không gọi mạng.
 * Task sau thay loginMock bằng `http.post('/auth/login', body)` (đi qua src/api/client.ts), lưu token qua Rust.
 * Quy ước giả lập để thử đủ trạng thái màn hình:
 *   - mật khẩu "sai"            → AUTH_INVALID
 *   - tên đăng nhập "instructor" → AUTH_ROLE_NOT_ALLOWED (Launcher chỉ cho Trainee)
 *   - còn lại                    → đăng nhập được
 */
const DELAY_MS = 900;

function loginMock({ username, password }: LoginRequest): Promise<Session> {
  return new Promise((resolve, reject) => {
    window.setTimeout(() => {
      if (password === 'sai') {
        reject({
          code: 'AUTH_INVALID',
          message: 'Sai tên đăng nhập hoặc mật khẩu',
          details: [],
        } satisfies ApiError);
        return;
      }
      if (username.toLowerCase() === 'instructor') {
        reject({
          code: 'AUTH_ROLE_NOT_ALLOWED',
          message: 'Role not allowed',
          details: [],
        } satisfies ApiError);
        return;
      }
      resolve({
        userId: 'tr-0001',
        username,
        fullName: 'Nguyễn Văn An',
        role: 'Trainee',
        className: 'K18-01',
      });
    }, DELAY_MS);
  });
}

export function useLogin() {
  return useMutation({ mutationFn: loginMock });
}
