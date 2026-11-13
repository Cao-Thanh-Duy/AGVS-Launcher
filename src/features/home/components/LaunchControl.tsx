import { Download, LoaderCircle, Play, RefreshCw, ShieldCheck, Wrench, X } from 'lucide-react';
import type { ReactNode } from 'react';

import { formatMegabytes } from '@/shared/lib/format';
import { cn } from '@/shared/lib/utils';

import type { HomeOverview, UpdatePreview } from '../types';

export type ClientStage = 'closed' | 'launching' | 'running';

const pillBase =
  'group relative flex h-[60px] items-center gap-[18px] overflow-hidden rounded-full pr-2 pl-7 text-base font-bold transition-[transform,box-shadow,opacity,background] duration-300 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40';
const darkPill = 'bg-primary text-primary-foreground shadow-cta';
const circle =
  'relative grid size-11 shrink-0 place-items-center rounded-full bg-primary-foreground text-primary transition-transform duration-500 ease-spring';

/**
 * Hành động chính ở chân sân khấu: "Vào mô phỏng" hoặc "Cập nhật" tùy trạng thái bản mô phỏng.
 * Bản bắt buộc / chưa cài → chỉ có nút cập nhật (BR-03). Bản tùy chọn → nút cập nhật phụ cạnh nút vào.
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
  const isError = update.stage === 'download-error' || update.stage === 'checksum-error';
  const errorText = update.stage === 'checksum-error' ? 'Gói lỗi SHA-256 · tải lại' : 'Tải bị gián đoạn';

  const launch = (
    <LaunchButton clientStage={clientStage} disabled={launchBlocked} hint={launchHint} onLaunch={onLaunch} />
  );

  switch (update.stage) {
    case 'checking':
      return (
        <BusyPill
          icon={<LoaderCircle className="size-[17px] animate-spin" />}
          title="Đang kiểm tra"
          sub="Đối chiếu bản trên máy với bản phát hành"
        />
      );
    case 'downloading':
      return <DownloadPill overview={overview} update={update} />;
    case 'verifying':
      return (
        <BusyPill
          icon={<ShieldCheck className="size-[17px] animate-pulse" />}
          title="Đang xác minh"
          sub="Kiểm tra SHA-256 của gói"
        />
      );
    case 'installing':
      return (
        <BusyPill
          icon={<Wrench className="size-[17px] animate-[float_1s_ease-in-out_infinite]" />}
          title="Đang cài đặt"
          sub="Sắp xong, vui lòng đợi"
        />
      );
    case 'mandatory':
    case 'not-installed':
      return (
        <UpdateButton
          title={
            update.stage === 'not-installed' ? 'Cài bản mô phỏng' : `Cập nhật ${overview.publishedVersion}`
          }
          sub={`${size} · cần trước khi vào`}
          onClick={update.startDownload}
        />
      );
    case 'optional':
      return (
        <div className="flex items-center gap-2.5">
          <SecondaryUpdate
            label={`Cập nhật ${overview.publishedVersion}`}
            sub={`${size} · tùy chọn`}
            onClick={update.startDownload}
          />
          {launch}
        </div>
      );
    default:
      if (isError && update.releaseMandatory)
        return <UpdateButton title="Thử lại cập nhật" sub={errorText} onClick={update.startDownload} retry />;
      if (isError)
        return (
          <div className="flex items-center gap-2.5">
            <SecondaryUpdate label="Thử lại cập nhật" sub={errorText} onClick={update.startDownload} retry />
            {launch}
          </div>
        );
      return launch;
  }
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
        ? 'Mô phỏng đang chạy'
        : 'Vào mô phỏng';
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onLaunch}
      title={hint}
      className={cn(
        pillBase,
        darkPill,
        'enabled:hover:-translate-y-0.5 enabled:hover:shadow-[0_16px_32px_rgb(14_15_17/0.32)] enabled:active:scale-[0.97] disabled:cursor-not-allowed',
        disabled && clientStage === 'closed' && 'opacity-45 shadow-none',
      )}
    >
      {clientStage === 'running' && (
        <span className="relative flex size-2">
          <span className="absolute inset-0 animate-[ping-soft_1.6s_ease-out_infinite] rounded-full bg-ok-soft" />
          <span className="relative size-2 rounded-full bg-ok-soft" />
        </span>
      )}
      {label}
      <span className={cn(circle, 'group-enabled:group-hover:scale-110')}>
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

function UpdateButton({
  title,
  sub,
  onClick,
  retry,
}: {
  title: string;
  sub: string;
  onClick: () => void;
  retry?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        pillBase,
        darkPill,
        'hover:-translate-y-0.5 hover:shadow-[0_16px_32px_rgb(14_15_17/0.32)] active:scale-[0.97]',
      )}
    >
      {/* Vệt sáng quét ngang gợi ý cần bấm */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-[shimmer_3.2s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-white/15 to-transparent"
      />
      <span className="relative flex flex-col items-start leading-tight text-gold">
        {title}
        <span className="text-[11px] font-medium opacity-70">{sub}</span>
      </span>
      <span className={cn(circle, 'group-hover:translate-y-0.5')}>
        {retry ? (
          <RefreshCw className="size-4 group-hover:animate-spin" />
        ) : (
          <Download className="size-4 stroke-[2.2]" />
        )}
      </span>
    </button>
  );
}

function SecondaryUpdate({
  label,
  sub,
  onClick,
  retry,
}: {
  label: string;
  sub: string;
  onClick: () => void;
  retry?: boolean;
}) {
  return (
    // Gọn thành nút tròn để chân sân khấu không xuống dòng; rê chuột thì bung ra hiện chữ
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label} (${sub})`}
      title={`${label} · ${sub}`}
      className="group relative flex h-[60px] items-center rounded-full bg-stage-chip p-2 text-sm font-bold text-stage-chip-fg backdrop-blur-sm transition-[transform,background] duration-300 hover:-translate-y-0.5 focus-visible:outline-none active:scale-[0.97]"
    >
      <span className="flex max-w-0 flex-col items-start overflow-hidden leading-tight whitespace-nowrap opacity-0 transition-[max-width,opacity,padding] duration-500 ease-out-expo group-hover:max-w-[170px] group-hover:px-3 group-hover:opacity-100 group-focus-visible:max-w-[170px] group-focus-visible:px-3 group-focus-visible:opacity-100">
        {label}
        <span className="text-[11px] font-medium opacity-65">{sub}</span>
      </span>
      <span className="relative grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-transform duration-500 ease-spring group-hover:translate-y-0.5">
        {retry ? <RefreshCw className="size-4" /> : <Download className="size-4" />}
        <span className="absolute -top-0.5 -right-0.5 size-3 rounded-full border-2 border-stage-chip bg-gold" />
      </span>
    </button>
  );
}

function BusyPill({ icon, title, sub }: { icon: ReactNode; title: string; sub: string }) {
  return (
    <div role="status" aria-live="polite" className={cn(pillBase, darkPill, 'cursor-default')}>
      <span className="flex flex-col items-start leading-tight text-gold">
        {title}
        <span className="text-[11px] font-medium opacity-70">{sub}</span>
      </span>
      <span className={circle}>{icon}</span>
    </div>
  );
}

function DownloadPill({ overview, update }: { overview: HomeOverview; update: UpdatePreview }) {
  const progress = Math.min(100, Math.round((update.downloadedBytes / overview.packageSizeBytes) * 100));
  const remaining = Math.ceil(
    (overview.packageSizeBytes - update.downloadedBytes) / update.speedBytesPerSecond,
  );
  return (
    <div className={cn(pillBase, darkPill, 'min-w-[290px] cursor-default justify-between')}>
      {/* Lớp vàng đầy dần theo tiến độ */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 bg-gold/20 transition-[width] duration-500 ease-out"
        style={{ width: `${progress}%` }}
      />
      <span
        role="progressbar"
        aria-label="Tiến độ tải bản mô phỏng"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="relative flex flex-col items-start leading-tight text-gold"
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
        className={cn(circle, 'hover:rotate-90 active:scale-90')}
      >
        <X className="size-4 stroke-[2.2]" />
      </button>
    </div>
  );
}
