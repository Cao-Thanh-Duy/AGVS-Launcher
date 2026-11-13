import { useQuery } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

import { http } from '@/api/client';
import { inTauri, invokeDesktop } from '@/shared/lib/tauri';

/*
 * Trạng thái máy chủ ở Login + Home: hỏi GET /health của Backend (không cần token) mỗi 15 giây.
 * App desktop hỏi qua Rust (`server_health`) để dùng đúng URL Backend của bản build, giống luồng đăng nhập.
 * Máy mất mạng thì báo ngay, không đợi lượt hỏi kế tiếp.
 */
const POLL_MS = 15_000;

function subscribe(onChange: () => void) {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

export function useServerStatus(): { online: boolean; label: string } {
  const networkUp = useSyncExternalStore(subscribe, () => navigator.onLine);
  const health = useQuery({
    queryKey: ['shared', 'health'],
    queryFn: () =>
      inTauri
        ? invokeDesktop<boolean>('server_health')
        : http.get('/health', { timeout: 4_000 }).then(() => true),
    refetchInterval: POLL_MS,
    retry: false,
    enabled: networkUp,
  });
  // Chưa có kết quả lần đầu → coi như trực tuyến để không nháy đỏ lúc mở app
  const online = networkUp && health.data !== false && !health.isError;
  return { online, label: online ? 'Trực tuyến' : 'Mất kết nối' };
}
