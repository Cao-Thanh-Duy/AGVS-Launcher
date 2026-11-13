import { useSyncExternalStore } from 'react';

/*
 * Trạng thái kết nối hiển thị ở Login + Home.
 * Đăng nhập và Home còn dùng dữ liệu giả nên tạm lấy theo mạng của máy (navigator.onLine).
 * Task 1.10: thay bằng ping API thật (vd. GET /health qua `http`) để biết chính máy chủ AGVS có trả lời không.
 */
function subscribe(onChange: () => void) {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

export function useServerStatus(): { online: boolean; label: string } {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine);
  return { online, label: online ? 'Trực tuyến' : 'Mất kết nối' };
}
