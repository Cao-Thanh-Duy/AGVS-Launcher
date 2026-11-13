import { useEffect, useRef, useState } from 'react';

import { toApiError } from '@/api/client';
import { inTauri, invokeDesktop } from '@/shared/lib/tauri';

import type { ClientStage } from '../components/LaunchControl';

/** Nội dung %LOCALAPPDATA%\AGVS\client-status.json do Unity ghi (ClientStatusFile.cs). */
interface ClientStatus {
  state: 'STARTING' | 'RUNNING' | 'FAILED' | 'CLOSED';
  messageCode: string | null;
  processId: number;
}

export interface ClientSession {
  stage: ClientStage;
  description: string | null;
  /** Lỗi cần báo cho người dùng (mở không được, Unity báo FAILED). */
  error: string | null;
  launch: (exerciseId?: string) => void;
  dismissError: () => void;
  /** Bản trình duyệt: giả lập chạy / tắt để xem giao diện. */
  toggleDemo: () => void;
}

const POLL_MS = 2_000;
// Unity cần vài giây để hiện cửa sổ; quá thời gian này mà chưa thấy tiến trình thì báo lỗi
const LAUNCH_TIMEOUT_MS = 30_000;

const FAILED_TEXT: Record<string, string> = {
  'MSG-21': 'Phiên đăng nhập của mô phỏng đã hết hạn. Hãy mở lại từ Launcher. (MSG-21)',
  'MSG-23': 'Bản mô phỏng không khởi động được. Hãy cập nhật hoặc cài lại. (MSG-23)',
};

interface ClientStatusView {
  running: boolean;
  status: ClientStatus | null;
  description: string | null;
}

function useDesktopSession(): ClientSession {
  const [running, setRunning] = useState(false);
  const [launchingSince, setLaunchingSince] = useState<number | null>(null);
  const [description, setDescription] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reportedFailure = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    const poll = () =>
      invokeDesktop<ClientStatusView>('client_status')
        .then((view) => {
          if (!active) return;
          setRunning(view.running);
          setDescription(view.running ? view.description : null);
          if (view.running && view.status?.state === 'RUNNING') setLaunchingSince(null);
          if (
            view.status?.state === 'FAILED' &&
            view.status.messageCode &&
            view.status.processId !== reportedFailure.current
          ) {
            reportedFailure.current = view.status.processId;
            setLaunchingSince(null);
            setError(
              FAILED_TEXT[view.status.messageCode] ?? `Mô phỏng báo lỗi (${view.status.messageCode}).`,
            );
          }
        })
        .catch(() => undefined);
    void poll();
    const timer = window.setInterval(() => void poll(), POLL_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (launchingSince === null) return;
    const timer = window.setTimeout(() => {
      setLaunchingSince(null);
      setError('Bản mô phỏng chưa mở được. Hãy thử lại hoặc cài lại bản mô phỏng.');
    }, LAUNCH_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [launchingSince]);

  const launch = (exerciseId?: string) => {
    setError(null);
    if (running) {
      invokeDesktop('client_focus').catch((failure: unknown) => {
        setError(toApiError(failure)?.message ?? 'Không mở lại được cửa sổ mô phỏng.');
      });
      return;
    }
    setLaunchingSince(Date.now());
    invokeDesktop<number>('client_launch', {
      request: { exerciseId: exerciseId ?? null },
    }).catch((failure: unknown) => {
      setLaunchingSince(null);
      setError(toApiError(failure)?.message ?? 'Không mở được bản mô phỏng.');
    });
  };

  const stage: ClientStage = launchingSince !== null ? 'launching' : running ? 'running' : 'closed';
  return {
    stage,
    description,
    error,
    launch,
    dismissError: () => setError(null),
    toggleDemo: () => undefined,
  };
}

function usePreviewSession(): ClientSession {
  const [stage, setStage] = useState<ClientStage>('closed');
  useEffect(() => {
    if (stage !== 'launching') return;
    const timer = window.setTimeout(() => setStage('running'), 1200);
    return () => window.clearTimeout(timer);
  }, [stage]);
  return {
    stage,
    description: stage === 'running' ? 'Luyện tập · Đẩy lùi A320 — Bước 2/5' : null,
    error: null,
    launch: () => {
      if (stage === 'closed') setStage('launching');
    },
    dismissError: () => undefined,
    toggleDemo: () => setStage((s) => (s === 'closed' ? 'running' : 'closed')),
  };
}

/** Phiên Simulation Client: app desktop đọc tiến trình + client-status.json thật; trình duyệt giả lập. */
export const useClientSession = inTauri ? useDesktopSession : usePreviewSession;
