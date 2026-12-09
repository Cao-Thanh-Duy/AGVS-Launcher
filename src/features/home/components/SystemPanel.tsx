import { AppWindow, Layers, MonitorPlay, RefreshCw, Server, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { StatusPill } from '@/shared/components/StatusPill';
import { env } from '@/shared/constants/env';
import { cn } from '@/shared/lib/utils';

import type { HomeOverview, UpdatePreview, UpdateStage } from '../types';
import type { ClientStage } from './LaunchControl';

const BUSY: UpdateStage[] = ['checking', 'downloading', 'verifying', 'installing'];

function versionPill(stage: UpdateStage, progress: number) {
  switch (stage) {
    case 'up-to-date':
      return <StatusPill tone="neutral">Mới nhất</StatusPill>;
    case 'optional':
    case 'mandatory':
      // số bản mới nằm ở dòng phụ ("1.0.18 → 1.0.20"); viên ngắn để không đè tiêu đề khi thẻ hẹp (Duy 09/12)
      return <StatusPill tone="warn">Có bản mới</StatusPill>;
    case 'not-installed':
      return <StatusPill tone="warn">Chưa cài</StatusPill>;
    case 'no-release':
      return <StatusPill tone="neutral">Chưa phát hành</StatusPill>;
    case 'downloading':
      return (
        <StatusPill tone="warn" pulse>
          Tải {progress}%
        </StatusPill>
      );
    case 'checking':
      return <StatusPill tone="neutral">Đang kiểm tra</StatusPill>;
    case 'verifying':
      return <StatusPill tone="neutral">SHA-256</StatusPill>;
    case 'installing':
      return <StatusPill tone="neutral">Đang cài</StatusPill>;
    default:
      return <StatusPill tone="error">Lỗi tải</StatusPill>;
  }
}

/** Thẻ trạng thái: máy chủ, phiên bản bản mô phỏng (+ kiểm tra cập nhật), phiên bản Launcher, phiên Simulation Client. */
export function SystemPanel({
  overview,
  update,
  server,
  clientStage,
  launchHint,
}: {
  overview: HomeOverview;
  update: UpdatePreview;
  server: { online: boolean; label: string };
  clientStage: ClientStage;
  launchHint: string;
}) {
  const progress = Math.min(100, Math.round((update.downloadedBytes / overview.packageSizeBytes) * 100));
  const busy = BUSY.includes(update.stage);

  return (
    <section
      aria-label="Trạng thái hệ thống"
      className="flex animate-[rise_.8s_var(--ease-out-expo)_.3s_both] flex-col gap-0.5 rounded-[28px] bg-card p-2"
    >
      <Row icon={Server} title="Máy chủ">
        <StatusPill tone={server.online ? 'ok' : 'error'} pulse={server.online}>
          {server.label}
        </StatusPill>
      </Row>
      <Divider />
      <Row
        icon={Layers}
        title="Bản mô phỏng"
        sub={
          <span className="font-mono">
            {update.installedVersion ?? '—'}
            {(update.stage === 'optional' || update.stage === 'mandatory') && overview.publishedVersion && (
              <span className="text-warn"> → {overview.publishedVersion}</span>
            )}
          </span>
        }
        action={
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Kiểm tra cập nhật"
                disabled={busy}
                onClick={update.checkForUpdates}
                className="grid size-7 place-items-center rounded-full text-muted-foreground transition-[color,background,transform] duration-300 hover:bg-foreground/[0.07] hover:text-foreground active:scale-90 disabled:opacity-40"
              >
                <RefreshCw className={cn('size-3.5', update.stage === 'checking' && 'animate-spin')} />
              </button>
            </TooltipTrigger>
            <TooltipContent>Kiểm tra cập nhật</TooltipContent>
          </Tooltip>
        }
      >
        {versionPill(update.stage, progress)}
      </Row>
      {update.stage === 'downloading' && (
        <div className="mx-3 -mt-1 mb-1 h-1 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
      <Divider />
      {/* Duy 06/12: sau khi đăng nhập không còn chỗ nào xem phiên bản của chính Launcher */}
      <Row icon={AppWindow} title="Launcher" sub={<span className="font-mono">v{env.appVersion}</span>} />
      <Divider />
      <Row icon={MonitorPlay} title="Mô phỏng" sub={launchHint}>
        <StatusPill tone={clientStage === 'running' ? 'ok' : 'neutral'} pulse={clientStage !== 'closed'}>
          {clientStage === 'running' ? 'Đang chạy' : clientStage === 'launching' ? 'Đang mở' : 'Chưa mở'}
        </StatusPill>
      </Row>
    </section>
  );
}

function Row({
  icon: Icon,
  title,
  sub,
  action,
  children,
}: {
  icon: LucideIcon;
  title: string;
  sub?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="group flex min-h-14 items-center gap-3 px-2.5 py-1.5">
      <span className="grid size-[38px] shrink-0 place-items-center rounded-full bg-secondary transition-transform duration-500 ease-spring group-hover:scale-110 group-hover:-rotate-6">
        <Icon className="size-[17px] stroke-[1.8]" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col leading-tight">
        <span className="flex min-w-0 items-center gap-1 text-sm font-semibold whitespace-nowrap">
          <span className="truncate">{title}</span>
          {action && <span className="shrink-0">{action}</span>}
        </span>
        {sub && <span className="truncate text-xs text-muted-foreground">{sub}</span>}
      </span>
      {children && <span className="shrink-0">{children}</span>}
    </div>
  );
}

function Divider() {
  return <div className="mx-3 h-px bg-border" />;
}
