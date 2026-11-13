import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';

// Chỉ là tuỳ chọn hiển thị trên máy này nên lưu localStorage (không phải dữ liệu nhạy cảm như token).
const KEY = 'agvs.theme';
const listeners = new Set<() => void>();

function read(): Theme {
  try {
    return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

let current: Theme = read();

function apply(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

/** Gọi một lần trong main.tsx trước khi render để không nháy màu sai lúc mở app. */
export function initTheme() {
  apply(current);
}

function set(theme: Theme) {
  current = theme;
  apply(theme);
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Không lưu được thì vẫn đổi trong phiên này
  }
  listeners.forEach((l) => l());
}

/**
 * Đổi sáng/tối. Có toạ độ nút bấm thì chế độ mới lan ra thành vòng tròn từ đó (View Transitions API);
 * WebView/trình duyệt không hỗ trợ hoặc người dùng tắt chuyển động → đổi ngay.
 */
function toggle(origin?: { x: number; y: number }) {
  const next: Theme = current === 'dark' ? 'light' : 'dark';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!origin || reduce || typeof document.startViewTransition !== 'function') {
    set(next);
    return;
  }
  const root = document.documentElement.style;
  root.setProperty('--reveal-x', `${origin.x}px`);
  root.setProperty('--reveal-y', `${origin.y}px`);
  root.setProperty(
    '--reveal-r',
    `${Math.hypot(Math.max(origin.x, innerWidth - origin.x), Math.max(origin.y, innerHeight - origin.y))}px`,
  );
  document.startViewTransition(() => set(next));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, () => current);
  return { theme, toggle };
}
