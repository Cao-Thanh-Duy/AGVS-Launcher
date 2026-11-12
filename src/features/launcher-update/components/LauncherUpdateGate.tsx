import type { ReactNode } from 'react';

import { TitleBar } from '@/components/layout/TitleBar';
import { Button } from '@/components/ui/button';
import { ApronBackdrop } from '@/shared/components/ApronBackdrop';

import { useLauncherUpdate } from '../hooks/useLauncherUpdate';

/** Che toàn bộ Launcher khi có bản mới (trước L-01). Bản bắt buộc không có đường bỏ qua (BR-45). */
export function LauncherUpdateGate({ children }: { children: ReactNode }) {
  const { state, install, skip } = useLauncherUpdate();

  if (state.step === 'none') return children;

  const { update } = state;
  const failed = state.step === 'failed';

  return (
    <div className="relative isolate grid h-full place-items-center px-5 pt-18 pb-5">
      <ApronBackdrop />
      <TitleBar />
      <main className="w-full max-w-md rounded-3xl p-6 launcher-glass sm:p-8">
        <h1 className="text-3xl font-semibold tracking-tight">
          {failed ? 'Chưa cập nhật được' : 'Cập nhật Launcher'}
        </h1>

        {failed ? (
          <p role="alert" className="mt-2 mb-9 text-sm text-destructive">
            Không cập nhật được Launcher. Hãy thử lại, hoặc tải bộ cài từ trang AGVS.
          </p>
        ) : (
          <p className="mt-2 mb-9 text-sm text-muted-foreground">
            Đã có Launcher phiên bản <span className="font-mono">{update.version}</span>.
            {state.step === 'installing' && ' Đang cập nhật, Launcher sẽ khởi động lại.'}
          </p>
        )}

        {state.step === 'installing' ? (
          <div
            role="progressbar"
            aria-label="Tiến độ cập nhật Launcher"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={state.percent ?? undefined}
            className="h-2 overflow-hidden rounded-full bg-secondary"
          >
            <div
              className="h-full rounded-full bg-brand transition-[width]"
              style={{ width: `${state.percent ?? 5}%` }}
            />
          </div>
        ) : (
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => void install(update)}>{failed ? 'Thử lại' : 'Cập nhật ngay'}</Button>
            {!update.mandatory && (
              <Button variant="secondary" onClick={skip}>
                Bỏ qua lần này
              </Button>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
