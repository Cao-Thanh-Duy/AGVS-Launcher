import { getCurrentWindow } from '@tauri-apps/api/window';
import { isTauri } from '@tauri-apps/api/core';

/**
 * Lớp mỏng quanh API cửa sổ Tauri. Khi chạy `npm run dev` trên trình duyệt (không có Tauri) thì các hàm
 * không làm gì — để dựng giao diện mà không cần Rust.
 */
export const inTauri = isTauri();

export const appWindow = {
  minimize: () => (inTauri ? getCurrentWindow().minimize() : Promise.resolve()),
  toggleMaximize: () => (inTauri ? getCurrentWindow().toggleMaximize() : Promise.resolve()),
  close: () => (inTauri ? getCurrentWindow().close() : Promise.resolve()),
};
