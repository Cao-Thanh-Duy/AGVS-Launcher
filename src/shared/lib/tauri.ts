import { getCurrentWindow } from '@tauri-apps/api/window';
import { invoke, isTauri } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import { relaunch } from '@tauri-apps/plugin-process';
import { check } from '@tauri-apps/plugin-updater';

/**
 * Lớp mỏng quanh API cửa sổ Tauri. Khi chạy `npm run dev` trên trình duyệt (không có Tauri) thì các hàm
 * không làm gì — để dựng giao diện mà không cần Rust.
 */
export const inTauri = isTauri();
export const invokeDesktop = invoke;

/** Nghe sự kiện Rust gửi lên (tiến độ tải, yêu cầu thoát). Ngoài Tauri: không làm gì. */
export function listenDesktop<T>(event: string, handler: (payload: T) => void): Promise<UnlistenFn> {
  if (!inTauri) return Promise.resolve(() => undefined);
  return listen<T>(event, (e) => handler(e.payload));
}

export const appWindow = {
  minimize: () => (inTauri ? getCurrentWindow().minimize() : Promise.resolve()),
  toggleMaximize: () => (inTauri ? getCurrentWindow().toggleMaximize() : Promise.resolve()),
  close: () => (inTauri ? getCurrentWindow().close() : Promise.resolve()),
};

export interface LauncherUpdate {
  version: string;
  mandatory: boolean;
  /** Tải, kiểm tra chữ ký, cài rồi khởi động lại. Chữ ký sai thì plugin báo lỗi và không cài. */
  install: (onProgress: (percent: number | null) => void) => Promise<void>;
}

/** Hỏi GET /launcher/update (cấu hình ở tauri.conf.json). Chạy trên trình duyệt thì không có cập nhật. */
export async function checkLauncherUpdate(): Promise<LauncherUpdate | null> {
  if (!inTauri) return null;
  const update = await check({ timeout: 10_000 });
  if (!update) return null;
  return {
    version: update.version,
    mandatory: update.rawJson.mandatory === true,
    install: async (onProgress) => {
      let total = 0;
      let done = 0;
      await update.downloadAndInstall((event) => {
        if (event.event === 'Started') total = event.data.contentLength ?? 0;
        if (event.event === 'Progress') {
          done += event.data.chunkLength;
          onProgress(total > 0 ? Math.round((done / total) * 100) : null);
        }
      });
      await relaunch();
    },
  };
}
