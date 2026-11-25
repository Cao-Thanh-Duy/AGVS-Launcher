import { useEffect, useState } from 'react';

import { toApiError } from '@/api/client';
import { inTauri, invokeDesktop } from '@/shared/lib/tauri';

import type { ClientStage } from '../components/LaunchControl';

/** Nội dung %LOCALAPPDATA%\AGVS\client-status.json do Unity ghi (ClientStatusFile.cs). */
export interface ClientStatus {
  state: 'STARTING' | 'RUNNING' | 'FAILED' | 'CLOSED';
  screen?: string;
  activity?: string;
  exerciseName?: string;
  stageName?: string;
  offline?: boolean;
  messageCode?: string;
}

export interface ClientSession {
  stage: ClientStage;
  status: ClientStatus | null;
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

const ACTIVITY_LABEL: Record<string, string> = {
  EXPLORE: 'Khám phá',
  LEARN: 'Học',
  PRACTICE: 'Luyện tập',
  ASSIGNED: 'Bài được giao',
  DEMO: 'Trình diễn',
  TEST_RUN: 'Chạy thử',
};

const FAILED_TEXT: Record<string, string> = {
  'MSG-21': 'Phiên đăng nhập của mô phỏng đã hết hạn. Hãy mở lại từ Launcher. (MSG-21)',
  'MSG-23': 'Bản mô phỏng không khởi động được. Hãy cập nhật hoặc cài lại. (MSG-23)',
};

/** "Luyện tập · Đẩy lùi A320 — Bước 2/5" từ trạng thái Unity ghi. */
export function describeStatus(status: ClientStatus | null): string | null {
  if (!status) return null;
  const parts = [
    status.activity ? (ACTIVITY_LABEL[status.activity] ?? status.activity) : null,
    status.exerciseName && status.stageName
      ? `${status.exerciseName} — ${status.stageName}`
      : (status.exerciseName ?? null),
  ].filter(Boolean);
  if (parts.length === 0) return status.screen === 'MAIN_MENU' ? 'Đang ở menu chính' : null;
  return parts.join(' · ') + (status.offline ? ' (ngoại tuyến)' : '');
}

function useDesktopSession(): ClientSession {
  const [running, setRunning] = useState(false);
  const [launchingSince, setLaunchingSince] = useState<number | null>(null);
  const [status, setStatus] = useState<ClientStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const poll = () =>
      invokeDesktop<{ running: boolean; status: ClientStatus | null }>('client_status')
        .then((view) => {
          if (!active) return;
          setRunning(view.running);
          setStatus(view.status);
          if (view.running) setLaunchingSince(null);
          if (view.status?.state === 'FAILED' && view.status.messageCode)
            setError(
              FAILED_TEXT[view.status.messageCode] ?? `Mô phỏng báo lỗi (${view.status.messageCode}).`,
            );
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
      // đã chạy: chỉ đưa cửa sổ mô phỏng lên, không mở phiên thứ hai (BR-03)
      void invokeDesktop<boolean>('client_focus').catch(() => undefined);
      return;
    }
    setLaunchingSince(Date.now());
    invokeDesktop<number>('client_launch', { request: { exerciseId: exerciseId ?? null } }).catch(
      (failure: unknown) => {
        setLaunchingSince(null);
        setError(toApiError(failure)?.message ?? 'Không mở được bản mô phỏng.');
      },
    );
  };

  const stage: ClientStage = running ? 'running' : launchingSince !== null ? 'launching' : 'closed';
  return {
    stage,
    status: running ? status : null,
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
    status:
      stage === 'running'
        ? { state: 'RUNNING', activity: 'PRACTICE', exerciseName: 'Đẩy lùi A320', stageName: 'Bước 2/5' }
        : null,
    error: null,
    launch: () => setStage('launching'),
    dismissError: () => undefined,
    toggleDemo: () => setStage((s) => (s === 'closed' ? 'running' : 'closed')),
  };
}

/** Phiên Simulation Client: app desktop đọc tiến trình + client-status.json thật; trình duyệt giả lập. */
export const useClientSession = inTauri ? useDesktopSession : usePreviewSession;
