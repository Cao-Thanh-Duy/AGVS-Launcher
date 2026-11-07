import { useCallback, useEffect, useRef, useState } from 'react';

import { checkLauncherUpdate, type LauncherUpdate } from '@/shared/lib/tauri';

export type LauncherUpdateState =
  | { step: 'none' }
  | { step: 'available'; update: LauncherUpdate }
  | { step: 'installing'; update: LauncherUpdate; percent: number | null }
  | { step: 'failed'; update: LauncherUpdate };

/** Kiểm tra bản Launcher mới lúc khởi động (BR-45). Không kiểm tra được thì Launcher chạy tiếp như bình thường. */
export function useLauncherUpdate() {
  const [state, setState] = useState<LauncherUpdateState>({ step: 'none' });
  const started = useRef(false);

  const install = useCallback(async (update: LauncherUpdate) => {
    setState({ step: 'installing', update, percent: null });
    try {
      await update.install((percent) => setState({ step: 'installing', update, percent }));
    } catch {
      // Sai chữ ký hoặc mất mạng: gói bị bỏ, người dùng thử lại (MSG-82)
      setState({ step: 'failed', update });
    }
  }, []);

  useEffect(() => {
    // StrictMode gọi effect hai lần khi dev
    if (started.current) return;
    started.current = true;
    checkLauncherUpdate()
      .then((update) => {
        if (!update) return;
        if (update.mandatory) void install(update);
        else setState({ step: 'available', update });
      })
      .catch(() => undefined);
  }, [install]);

  return { state, install, skip: () => setState({ step: 'none' }) };
}
