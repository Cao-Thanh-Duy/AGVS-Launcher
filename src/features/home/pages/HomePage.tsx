import { Activity, ClipboardList, LoaderCircle, Play, Settings2 } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth, type Session } from '@/features/auth';
import { formatDateTime } from '@/shared/lib/format';

import { useHomeOverview, useUpdatePreview } from '../api/homeApi';
import { UpdateStatusCard } from '../components/UpdateStatusCard';
import type { HomeOverview, UpdateStage } from '../types';

type ClientStage = 'closed' | 'launching' | 'running';

const PREVIEW_STAGES: { value: UpdateStage; label: string }[] = [
  { value: 'checking', label: 'Đang kiểm tra' },
  { value: 'up-to-date', label: 'Đã mới nhất' },
  { value: 'optional', label: 'Bản mới tùy chọn' },
  { value: 'mandatory', label: 'Bản bắt buộc' },
  { value: 'downloading', label: 'Đang tải' },
  { value: 'verifying', label: 'Xác minh SHA-256' },
  { value: 'installing', label: 'Đang cài' },
  { value: 'download-error', label: 'Lỗi tải' },
  { value: 'checksum-error', label: 'Lỗi checksum' },
  { value: 'not-installed', label: 'Chưa cài' },
];

export function HomePage() {
  const { session } = useAuth();
  const { data, isPending, isError, refetch } = useHomeOverview();

  if (!session) return null;

  if (isPending) {
    return (
      <div
        className="mx-auto flex h-full max-w-6xl flex-col gap-5 px-5 pt-8 sm:px-8 lg:flex-row lg:justify-between lg:pt-20"
        aria-busy="true"
        aria-label="Đang tải trang chủ"
      >
        <Skeleton className="h-32 w-full max-w-sm rounded-3xl" />
        <Skeleton className="h-72 w-full max-w-sm rounded-3xl" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="grid h-full place-items-center p-5">
        <div className="space-y-4 rounded-3xl p-6 text-center launcher-glass">
          <p role="alert" className="text-sm">
            Không tải được trang chủ.
          </p>
          <Button type="button" variant="glass" onClick={() => void refetch()}>
            Thử lại
          </Button>
        </div>
      </div>
    );
  }

  return <HomeContent overview={data} role={session.user.role} />;
}

function HomeContent({ overview, role }: { overview: HomeOverview; role: Session['user']['role'] }) {
  const update = useUpdatePreview(overview);
  const [clientStage, setClientStage] = useState<ClientStage>('closed');
  const busyUpdate = ['checking', 'downloading', 'verifying', 'installing'].includes(update.stage);
  const failedMandatory =
    update.releaseMandatory && (update.stage === 'download-error' || update.stage === 'checksum-error');
  const launchBlocked =
    busyUpdate ||
    update.installedVersion === null ||
    update.stage === 'mandatory' ||
    failedMandatory ||
    clientStage !== 'closed';

  useEffect(() => {
    if (clientStage !== 'launching') return;
    const timer = window.setTimeout(() => setClientStage('running'), 1200);
    return () => window.clearTimeout(timer);
  }, [clientStage]);

  let launchHint = 'Bản mô phỏng trên máy đã sẵn sàng.';
  if (clientStage === 'launching') launchHint = 'Đang chờ Simulation Client mở trên máy.';
  else if (clientStage === 'running') launchHint = 'Huấn luyện · Đẩy lùi A320 · Bước 2/5';
  else if (update.installedVersion === null) launchHint = 'Cần cài bản mô phỏng trên máy trước.';
  else if (update.stage === 'mandatory') launchHint = 'Bản cập nhật bắt buộc chưa được cài.';
  else if (busyUpdate) launchHint = 'Hãy đợi kiểm tra hoặc cập nhật hoàn tất.';
  else if (failedMandatory) launchHint = 'Cập nhật chưa hoàn tất. Hãy thử lại.';

  return (
    <div className="h-full launcher-scroll overflow-y-auto">
      <div className="mx-auto grid w-full max-w-6xl gap-4 px-5 pt-5 pb-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(21rem,25rem)] lg:gap-8 lg:pt-15 lg:pr-12 lg:pb-8">
        <section
          aria-labelledby="simulation-heading"
          className="flex min-h-70 flex-col items-start lg:min-h-124 lg:pt-7"
        >
          <div className="flex flex-wrap items-center gap-3">
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-background/20 px-3 py-1.5 text-xs text-foreground backdrop-blur-md">
              <span
                className={
                  clientStage === 'running' ? 'size-1.5 rounded-full bg-ok' : 'size-1.5 rounded-full bg-brand'
                }
              />
              {clientStage === 'running' ? 'Đang chạy' : clientStage === 'launching' ? 'Đang mở' : 'Chưa mở'}
            </p>
            <span className="text-xs tracking-widest text-brand">BLISS-FOX F16D</span>
          </div>
          <h1
            id="simulation-heading"
            className="mt-4 max-w-lg text-4xl leading-tight font-medium tracking-tight text-balance sm:text-5xl lg:text-6xl"
          >
            Sân đỗ mô phỏng
          </h1>
          <button
            type="button"
            disabled={launchBlocked}
            aria-labelledby="launch-action"
            aria-describedby="launch-hint"
            onClick={() => setClientStage('launching')}
            className="group mt-5 inline-flex max-w-full items-center gap-3 rounded-full py-1.5 pr-4 pl-1.5 text-left launcher-glass transition-colors hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed lg:mt-7"
          >
            <span
              className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-transform group-active:scale-95 group-disabled:bg-foreground/15 group-disabled:text-foreground lg:size-14"
              aria-hidden="true"
            >
              {clientStage === 'launching' ? (
                <LoaderCircle className="size-5 animate-spin" />
              ) : clientStage === 'running' ? (
                <Activity className="size-5" />
              ) : (
                <Play className="ml-0.5 size-5" />
              )}
            </span>
            <span className="min-w-0">
              <span id="launch-action" className="block text-sm font-semibold">
                {clientStage === 'launching'
                  ? 'Đang mở mô phỏng…'
                  : clientStage === 'running'
                    ? 'Mô phỏng đang chạy'
                    : 'Vào mô phỏng'}
              </span>
              <span id="launch-hint" className="mt-0.5 block text-xs leading-4 text-muted-foreground">
                {launchHint}
              </span>
            </span>
          </button>
        </section>

        <div className="flex min-w-0 flex-col gap-3">
          <UpdateStatusCard overview={overview} update={update} />
          <ExerciseSummary role={role} assignments={overview.assignments} />

          {import.meta.env.DEV && (
            <details className="self-end text-xs text-muted-foreground">
              <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full px-3 py-2 transition-colors hover:bg-foreground/10 hover:text-foreground [&::-webkit-details-marker]:hidden">
                <Settings2 className="size-3.5" aria-hidden="true" /> Thử trạng thái
              </summary>
              <div className="mt-1 flex max-w-full flex-wrap items-center gap-2 rounded-2xl p-3 launcher-glass">
                <label htmlFor="update-preview">Cập nhật</label>
                <select
                  id="update-preview"
                  value={update.stage}
                  onChange={(event) => update.setPreviewStage(event.target.value as UpdateStage)}
                  className="min-w-0 rounded-full border border-input bg-card px-2 py-1 text-foreground"
                >
                  {PREVIEW_STAGES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <Button
                  type="button"
                  size="sm"
                  variant="glass"
                  onClick={() => setClientStage(clientStage === 'closed' ? 'running' : 'closed')}
                >
                  {clientStage === 'closed' ? 'Giả lập đang chạy' : 'Đặt mô phỏng về chưa mở'}
                </Button>
              </div>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}

function ExerciseSummary({
  role,
  assignments,
}: {
  role: Session['user']['role'];
  assignments: HomeOverview['assignments'];
}) {
  const isTrainee = role === 'TRAINEE';
  const next = assignments.nearest;
  return (
    <section
      aria-labelledby="exercise-heading"
      className="flex min-w-0 items-start gap-3 rounded-2xl p-4 launcher-glass"
    >
      <span
        className="grid size-9 shrink-0 place-items-center rounded-full border border-border bg-foreground/8 text-brand"
        aria-hidden="true"
      >
        <ClipboardList className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <h2 id="exercise-heading" className="text-sm font-semibold">
            {isTrainee ? 'Bài được giao' : 'Trình diễn và chạy thử'}
          </h2>
          {isTrainee && (
            <span className="text-xs text-muted-foreground">{assignments.openCount} đang mở</span>
          )}
        </div>
        {isTrainee && next && (
          <>
            <p className="mt-1 text-sm text-foreground">{next.title}</p>
            <p className="mt-1 text-xs leading-4 text-muted-foreground">
              {next.className} · Hạn {formatDateTime(next.dueAt)}
            </p>
          </>
        )}
        {!isTrainee && (
          <p className="mt-1 text-xs leading-5 text-muted-foreground">Mở mô phỏng để xem các bài đã duyệt.</p>
        )}
      </div>
    </section>
  );
}
