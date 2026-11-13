import type { ReactNode } from 'react';

import { WindowFrame } from '@/components/layout/WindowFrame';
import { Button } from '@/components/ui/button';
import { env } from '@/shared/constants/env';
import { MEDIA } from '@/shared/constants/media';

import { useLauncherUpdate } from '../hooks/useLauncherUpdate';

/** Che toàn bộ Launcher khi có bản mới (trước L-01). Bản bắt buộc không có đường bỏ qua (BR-45). */
export function LauncherUpdateGate({ children }: { children: ReactNode }) {
  const { state, install, skip } = useLauncherUpdate();

  if (state.step === 'none') return children;

  const { update } = state;
  const failed = state.step === 'failed';

  return (
    <WindowFrame>
      <div className="m-auto w-full max-w-[400px] animate-in px-10 duration-700 fade-in-0 slide-in-from-bottom-4">
        <span className="grid size-12 place-items-center rounded-full bg-logo shadow-cta">
          <img src={MEDIA.brand.iconWhite} alt="" className="size-8 object-contain" />
        </span>
        <h1 className="mt-6 text-3xl font-extrabold tracking-tight">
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
            className="h-2 overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width]"
              style={{ width: `${state.percent ?? 5}%` }}
            />
          </div>
        ) : (
          <div className="flex gap-3">
            <Button onClick={() => void install(update)}>{failed ? 'Thử lại' : 'Cập nhật ngay'}</Button>
            {!update.mandatory && (
              <Button variant="secondary" onClick={skip}>
                Bỏ qua lần này
              </Button>
            )}
          </div>
        )}

        <p className="mt-9 font-mono text-xs text-muted-foreground">Launcher v{env.appVersion}</p>
      </div>
    </WindowFrame>
  );
}
