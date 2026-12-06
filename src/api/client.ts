import axios, { isAxiosError } from 'axios';

import { env } from '@/shared/constants/env';

/**
 * Axios instance dùng chung — giống AGVS_Web. Feature KHÔNG tự tạo axios/fetch riêng.
 * Các lệnh xác thực của desktop dùng Rust để token không đi qua WebView.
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
  details: { field: string; message: string }[];
  status?: number;
  sessionEnded?: boolean;
  clientCloseFailed?: boolean;
}

/** Lấy ApiError từ lỗi axios; null nếu là lỗi mạng/timeout. */
export function toApiError(error: unknown): ApiError | null {
  if (isAxiosError<ApiError>(error) && error.response?.data?.code) return error.response.data;
  if (typeof error === 'object' && error !== null && 'code' in error && 'message' in error) {
    return error as ApiError;
  }
  return null;
}
