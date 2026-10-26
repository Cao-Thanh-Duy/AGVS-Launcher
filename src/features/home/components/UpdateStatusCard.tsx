import {
  CheckCircle2,
  CircleAlert,
  Download,
  HardDriveDownload,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatMegabytes } from '@/shared/lib/format';

import type { HomeOverview, UpdatePreview, UpdateStage } from '../types';

const STATUS_TEXT: Record<UpdateStage, { title: string; description: string }> = {
  checking: {
    title: 'Đang kiểm tra phiên bản',
    description: 'Đang đối chiếu bản trên máy với bản được phát hành.',
  },
  'up-to-date': {
    title: 'Đã là bản mới nhất',
    description: 'Bản mô phỏng trên máy đã sẵn sàng để sử dụng.',
  },
  optional: {
    title: 'Có bản cập nhật mới',
    description: 'Bạn có thể dùng bản hiện tại và cập nhật sau.',
  },
  mandatory: {
    title: 'Cần cập nhật trước khi mở',
    description: 'Bản phát hành này là bắt buộc. Hãy cài xong để vào mô phỏng.',
  },
  downloading: {
    title: 'Đang tải bản mô phỏng',
    description: 'Bạn có thể hủy và tiếp tục tải lại sau.',
  },
  verifying: {
    title: 'Đang xác minh SHA-256',
    description: 'Đang kiểm tra tính toàn vẹn của gói trước khi cài.',
  },
  installing: {
    title: 'Đang cài đặt',
    description: 'Vui lòng đợi đến khi bản mới sẵn sàng.',
  },
  'download-error': {
    title: 'Tải xuống bị gián đoạn',
    description: 'Không tải được gói mô phỏng. Hãy thử lại.',
  },
  'checksum-error': {
    title: 'Gói tải không hợp lệ',
    description: 'Mã SHA-256 không khớp. Gói đã bị loại bỏ; hãy tải lại.',
  },
  'not-installed': {
    title: 'Chưa cài bản mô phỏng',
    description: 'Cài Simulation Client trước khi vào mô phỏng.',
  },
};

const BUSY_STAGES: UpdateStage[] = ['checking', 'downloading', 'verifying', 'installing'];
const ERROR_STAGES: UpdateStage[] = ['download-error', 'checksum-error'];

function StatusIcon({ stage }: { stage: UpdateStage }) {
  if (stage === 'installing') return <Wrench className="size-5" />;
  if (stage === 'verifying') return <ShieldCheck className="size-5" />;
  if (BUSY_STAGES.includes(stage)) return <LoaderCircle className="size-5 animate-spin" />;
  if (ERROR_STAGES.includes(stage) || stage === 'mandatory') return <CircleAlert className="size-5" />;
  if (stage === 'up-to-date') return <CheckCircle2 className="size-5" />;
  return <HardDriveDownload className="size-5" />;
}

export function UpdateStatusCard({ overview, update }: { overview: HomeOverview; update: UpdatePreview }) {
  const progress = Math.min(100, Math.round((update.downloadedBytes / overview.packageSizeBytes) * 100));
  const remainingSeconds = Math.ceil(
    (overview.packageSizeBytes - update.downloadedBytes) / update.speedBytesPerSecond,
  );
  const isError = ERROR_STAGES.includes(update.stage);
  const isWarning = update.stage === 'mandatory' || update.stage === 'not-installed';
  const canInstall = ['optional', 'mandatory', 'not-installed'].includes(update.stage);
  const status = STATUS_TEXT[update.stage];

  return (
    <Card className="gap-5 bg-card/90 p-6">
      <CardHeader className="items-start">
        <div>
          <CardTitle>BẢN MÔ PHỎNG</CardTitle>
          <h2 className="mt-2 text-lg font-semibold xl:text-xl">Phiên bản & cập nhật</h2>
        </div>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={update.checkForUpdates}
          disabled={BUSY_STAGES.includes(update.stage)}
        >
          <RefreshCw />
          Kiểm tra cập nhật
        </Button>
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        <div className="grid grid-cols-2 gap-3">
          <Version label="Trên máy" value={update.installedVersion ?? 'Chưa cài'} />
          <Version label="Đã phát hành" value={overview.publishedVersion} />
        </div>

        <div
          role="status"
          aria-live="polite"
          className={`rounded-2xl border px-4 py-4 ${
            isError
              ? 'border-destructive/30 bg-destructive/10 text-destructive'
              : isWarning
                ? 'border-warn/30 bg-warn/10 text-warn'
                : update.stage === 'up-to-date'
                  ? 'border-ok/25 bg-ok/10 text-ok'
                  : 'border-brand/25 bg-brand/10 text-brand'
          }`}
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 shrink-0">
              <StatusIcon stage={update.stage} />
            </span>
            <div>
              <p className="font-semibold">{status.title}</p>
              <p className="mt-1 text-xs leading-5 text-foreground/75">{status.description}</p>
            </div>
          </div>
        </div>

        {update.stage === 'downloading' && (
          <div className="space-y-2.5">
            <div className="flex items-end justify-between gap-3 text-sm">
              <span className="font-semibold tabular-nums">{progress}%</span>
              <span className="text-right text-xs text-muted-foreground tabular-nums">
                {formatMegabytes(update.downloadedBytes)} / {formatMegabytes(overview.packageSizeBytes)}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Tiến độ tải bản mô phỏng"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              className="h-2 overflow-hidden rounded-full bg-white/10"
            >
              <div
                className="h-full rounded-full bg-brand transition-[width] duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              {formatMegabytes(update.speedBytesPerSecond)}/giây · còn khoảng {remainingSeconds} giây
            </p>
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-2">
          {canInstall && (
            <Button type="button" variant="brand" onClick={update.startDownload}>
              <Download />
              {update.stage === 'not-installed' ? 'Cài bản mô phỏng' : 'Tải và cài bản mới'}
            </Button>
          )}
          {update.stage === 'downloading' && (
            <Button type="button" variant="secondary" onClick={update.cancelDownload}>
              <X /> Hủy tải
            </Button>
          )}
          {isError && (
            <Button type="button" variant="secondary" onClick={update.startDownload}>
              <RefreshCw /> Thử lại
            </Button>
          )}
          <span className="text-xs text-muted-foreground">
            Gói cập nhật {formatMegabytes(overview.packageSizeBytes)}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

function Version({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-2xl border border-border bg-white/[0.03] px-4 py-3">
      <span className="block text-xs text-muted-foreground">{label}</span>
      <strong className="mt-1 block truncate font-mono text-lg font-semibold">{value}</strong>
    </div>
  );
}
