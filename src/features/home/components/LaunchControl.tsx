import { Ban, Download, LoaderCircle, Play, RefreshCw, ShieldCheck, Wrench, X } from 'lucide-react';
import type { ReactNode } from 'react';

import { formatMegabytes } from '@/shared/lib/format';
import { cn } from '@/shared/lib/utils';

import type { HomeOverview, UpdatePreview } from '../types';

export type ClientStage = 'closed' | 'launching' | 'running';

const pillBase =
  'group relative flex h-[60px] min-w-[240px] items-center justify-between gap-[18px] overflow-hidden rounded-full bg-primary pr-2 pl-7 text-base font-bold text-primary-foreground shadow-cta transition-[transform,box-shadow,opacity] duration-300 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40';
const hoverLift =
  'enabled:hover:-translate-y-0.5 enabled:hover:shadow-[0_16px_32px_rgb(14_15_17/0.32)] enabled:active:scale-[0.97] disabled:cursor-not-allowed';
const circle =
  'relative grid size-11 shrink-0 place-items-center rounded-full bg-primary-foreground text-primary transition-transform duration-500 ease-spring';

type Mode =
  | { kind: 'busy'; title: string; sub: string; icon: ReactNode }
  | { kind: 'action'; title: string; sub: string; icon: ReactNode; onClick: () => void }
  | { kind: 'download' }
  | { kind: 'launch' };

/**
 * MỘT nút chính ở chân sân khấu, đổi vai theo trạng thái bản mô phỏng:
 * chưa cài → Tải · có bản mới (tùy chọn hoặc bắt buộc) → Cập nhật · đang tải/xác minh/cài → tiến độ ·
 * lỗi → Thử lại · đã mới nhất → Vào mô phỏng. Đổi vai thì chữ và icon chuyển cảnh.
 */
export function LaunchControl({
  overview,
  update,
  clientStage,
  launchBlocked,
  launchHint,
  onLaunch,
}: {
  overview: HomeOverview;
  update: UpdatePreview;
  clientStage: ClientStage;
  launchBlocked: boolean;
  launchHint: string;
  onLaunch: () => void;
}) {
  const size = formatMegabytes(overview.packageSizeBytes);
  const mode = modeOf(update, overview.publishedVersion ?? '', size);

  if (clientStage !== 'closed' || mode.kind === 'launch')
    return (
      <LaunchButton
        clientStage={clientStage}
        disabled={launchBlocked}
        hint={launchHint}
        onLaunch={onLaunch}
      />
    );

  if (mode.kind === 'download') return <DownloadPill overview={overview} update={update} />;

  if (mode.kind === 'busy')
    return (
      <div role="status" aria-live="polite" className={cn(pillBase, 'cursor-default')}>
        <Label key={mode.title} title={mode.title} sub={mode.sub} />
        <span key={`${mode.title}-icon`} className={cn(circle, 'animate-in zoom-in-50')}>
          {mode.icon}
        </span>
      </div>
    );

  return (
    <button type="button" onClick={mode.onClick} className={cn(pillBase, hoverLift)}>
      {/* Vệt sáng quét ngang gợi ý cần bấm */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-[shimmer_3.2s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-primary-foreground/15 to-transparent"
      />
      <Label key={mode.title} title={mode.title} sub={mode.sub} />
      <span
        key={`${mode.title}-icon`}
        className={cn(circle, 'animate-in duration-500 zoom-in-50 group-hover:translate-y-0.5')}
      >
        {mode.icon}
      </span>
    </button>
  );
}

function modeOf(update: UpdatePreview, published: string, size: string): Mode {
  switch (update.stage) {
    case 'checking':
      return {
        kind: 'busy',
        title: 'Đang kiểm tra',
        sub: 'Đối chiếu bản trên máy với bản phát hành',
        icon: <LoaderCircle className="size-[17px] animate-spin" />,
      };
    case 'not-installed':
      return {
        kind: 'action',
        title: 'Tải bản mô phỏng',
        sub: `${size} · cần trước khi vào`,
        icon: <Download className="size-4 stroke-[2.2]" />,
        onClick: update.startDownload,
      };
    case 'optional':
    case 'mandatory':
      return {
        kind: 'action',
        title: `Cập nhật ${published}`,
        sub: `${size} · cập nhật để vào mô phỏng`,
        icon: <Download className="size-4 stroke-[2.2]" />,
        onClick: update.startDownload,
      };
    case 'downloading':
      return { kind: 'download' };
    case 'no-release':
      return {
        kind: 'busy',
        title: 'Chưa có bản phát hành',
        sub: 'Chờ quản trị viên phát hành Simulation Client',
        icon: <Ban className="size-[17px]" />,
      };
    case 'verifying':
      return {
        kind: 'busy',
        title: 'Đang xác minh',
        sub: 'Kiểm tra SHA-256 của gói',
        icon: <ShieldCheck className="size-[17px] animate-pulse" />,
      };
    case 'installing':
      return {
        kind: 'busy',
        title: 'Đang cài đặt',
        sub: 'Sắp xong, vui lòng đợi',
        icon: <Wrench className="size-[17px] animate-[float_1s_ease-in-out_infinite]" />,
      };
    case 'download-error':
    case 'checksum-error':
      return {
        kind: 'action',
        title: update.installedVersion === null ? 'Thử tải lại' : 'Thử cập nhật lại',
        sub: update.stage === 'checksum-error' ? 'Gói lỗi SHA-256 · đã loại bỏ' : 'Tải bị gián đoạn',
        icon: <RefreshCw className="size-4 group-hover:animate-spin" />,
        onClick: update.startDownload,
      };
    default:
      return { kind: 'launch' };
  }
}

function Label({ title, sub }: { title: string; sub: string }) {
  return (
    <span className="relative flex animate-[rise_.45s_var(--ease-out-expo)_both] flex-col items-start leading-tight text-gold">
      {title}
      <span className="text-[11px] font-medium opacity-70">{sub}</span>
    </span>
  );
}

function LaunchButton({
  clientStage,
  disabled,
  hint,
  onLaunch,
}: {
  clientStage: ClientStage;
  disabled: boolean;
  hint: string;
  onLaunch: () => void;
}) {
  const label =
    clientStage === 'launching'
      ? 'Đang mở mô phỏng…'
      : clientStage === 'running'
        ? 'Mở lại cửa sổ mô phỏng'
        : 'Vào mô phỏng';
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onLaunch}
      title={hint}
      className={cn(pillBase, hoverLift, disabled && clientStage === 'closed' && 'opacity-45 shadow-none')}
    >
      <span key={label} className="flex animate-[rise_.45s_var(--ease-out-expo)_both] items-center gap-3">
        {clientStage === 'running' && (
          <span className="relative flex size-2">
            <span className="absolute inset-0 animate-[ping-soft_1.6s_ease-out_infinite] rounded-full bg-ok" />
            <span className="relative size-2 rounded-full bg-ok" />
          </span>
        )}
        {label}
      </span>
      <span className={cn(circle, 'animate-in duration-500 zoom-in-50 group-enabled:group-hover:scale-110')}>
        {clientStage === 'launching' ? (
          <LoaderCircle className="size-[17px] animate-spin" />
        ) : (
          <Play className="ml-0.5 size-[15px] fill-current" />
        )}
        {clientStage === 'closed' && !disabled && (
          <span
            aria-hidden="true"
            className="absolute -inset-px animate-[ring-out_2.4s_ease-out_infinite] rounded-full border-2 border-primary-foreground/70"
          />
        )}
      </span>
    </button>
  );
}

function DownloadPill({ overview, update }: { overview: HomeOverview; update: UpdatePreview }) {
  const progress = Math.min(100, Math.round((update.downloadedBytes / overview.packageSizeBytes) * 100));
  const remaining = Math.ceil(
    (overview.packageSizeBytes - update.downloadedBytes) / update.speedBytesPerSecond,
  );
  return (
    <div className={cn(pillBase, 'min-w-[290px] cursor-default')}>
      {/* Lớp vàng đầy dần theo tiến độ */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 bg-gold/25 transition-[width] duration-500 ease-out"
        style={{ width: `${progress}%` }}
      />
      <span
        role="progressbar"
        aria-label="Tiến độ tải bản mô phỏng"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="relative flex animate-[rise_.45s_var(--ease-out-expo)_both] flex-col items-start leading-tight text-gold"
      >
        <span className="tabular-nums">Đang tải {progress}%</span>
        <span className="text-[11px] font-medium tabular-nums opacity-70">
          {formatMegabytes(update.speedBytesPerSecond)}/giây · còn khoảng {remaining} giây
        </span>
      </span>
      <button
        type="button"
        aria-label="Hủy tải"
        title="Hủy tải"
        onClick={update.cancelDownload}
        className={cn(circle, 'animate-in zoom-in-50 hover:rotate-90 active:scale-90')}
      >
        <X className="size-4 stroke-[2.2]" />
      </button>
    </div>
  );
}
