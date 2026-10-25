import axios, { isAxiosError } from 'axios';

import { env } from '@/shared/constants/env';

/**
 * Axios instance dùng chung — giống AGVS_Web. Feature KHÔNG tự tạo axios/fetch riêng.
 * Task sau: gắn access token sau đăng nhập, làm mới khi 401, lưu token an toàn qua Rust (không localStorage).
 */
export const http = axios.create({
  baseURL: env.apiUrl,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

/** Lỗi chuẩn backend (task 0.3): { code, message, details[] } */
export interface ApiError {
  code: string;
  message: string;
  details: unknown[];
  lockedUntil?: string;
}

/** Lấy ApiError từ lỗi axios; null nếu là lỗi mạng/timeout. */
export function toApiError(error: unknown): ApiError | null {
  if (isAxiosError<ApiError>(error) && error.response?.data?.code) return error.response.data;
  if (typeof error === 'object' && error !== null && 'code' in error && 'message' in error) {
    return error as ApiError;
  }
  return null;
}
