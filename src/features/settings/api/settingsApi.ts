import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { inTauri, invokeDesktop } from '@/shared/lib/tauri';

import type { InstallDirInfo } from '../types';

/*
 * App desktop: thư mục cài qua command Rust (install_dir.rs) — đọc, mở Explorer, hộp chọn thư mục, đổi + chuyển bản cài.
 * Chạy trên trình duyệt (npm run dev): dữ liệu giả để dựng giao diện, các nút đổi / mở không làm gì.
 */
const MOCK: InstallDirInfo = {
  path: String.raw`C:\Users\hocvien\AppData\Local\AGVS\Client`,
  defaultPath: String.raw`C:\Users\hocvien\AppData\Local\AGVS\Client`,
  isDefault: true,
  installedVersion: '1.0.0',
  usedBytes: 1.2 * 1024 * 1024 * 1024,
  freeBytes: 86 * 1024 * 1024 * 1024,
};

export const settingsKeys = { installDir: ['settings', 'install-dir'] as const };

export function useInstallDir() {
  return useQuery({
    queryKey: settingsKeys.installDir,
    queryFn: () => (inTauri ? invokeDesktop<InstallDirInfo>('client_install_dir') : Promise.resolve(MOCK)),
  });
}

/** Mở thư mục cài trong File Explorer. */
export function openInstallDir() {
  return inTauri ? invokeDesktop<void>('client_open_install_dir') : Promise.resolve();
}

/** Hộp chọn thư mục của Windows → đường dẫn sẽ cài (Rust tự thêm "AGVS Client" nếu thư mục có dữ liệu khác). Hủy → null. */
export function pickInstallDir() {
  return inTauri ? invokeDesktop<string | null>('client_pick_install_dir') : Promise.resolve(null);
}

/** Đổi thư mục cài (null = về mặc định); bản đang cài được chuyển sang thư mục mới. */
export function useChangeInstallDir() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (path: string | null) =>
      inTauri
        ? invokeDesktop<InstallDirInfo>('client_set_install_dir', { request: { path } })
        : Promise.resolve({ ...MOCK, path: path ?? MOCK.defaultPath, isDefault: path === null }),
    onSuccess: (info) => {
      queryClient.setQueryData(settingsKeys.installDir, info);
      // Trang chủ đọc lại bản trên máy ở thư mục mới (khóa ['home', …] của features/home)
      void queryClient.invalidateQueries({ queryKey: ['home'] });
    },
  });
}

/** Gỡ bản mô phỏng khỏi thư mục cài (không đụng kết quả chưa gửi / đăng nhập đã ghi nhớ). */
export function useUninstallClient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      inTauri
        ? invokeDesktop<InstallDirInfo>('client_uninstall')
        : Promise.resolve({ ...MOCK, installedVersion: null, usedBytes: 0 }),
    onSuccess: (info) => {
      queryClient.setQueryData(settingsKeys.installDir, info);
      // Trang chủ thấy chưa cài → nút chính thành Tải (khóa ['home', …] của features/home)
      void queryClient.invalidateQueries({ queryKey: ['home'] });
    },
  });
}
