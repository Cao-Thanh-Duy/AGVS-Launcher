import { ArrowRight, LogOut, Play, Settings2, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth, type Session } from '@/features/auth';
import { MEDIA } from '@/shared/constants/media';
import { ROUTES } from '@/shared/constants/routes';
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

const ROLE_LABEL = {
  Trainee: 'Học viên',
  Instructor: 'Giảng viên',
  'Training Manager': 'Quản lý đào tạo',
} as const;

function initialsOf(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  return ((parts.at(-2)?.[0] ?? '') + (parts.at(-1)?.[0] ?? '')).toUpperCase();
}

export function HomePage() {
  const { session, logout } = useAuth();
  const navigate = useNavigate();
  const { data, isPending, isError, refetch } = useHomeOverview();

  if (!session) return null;

  if (isPending) {
    return (
      <div className="flex h-full flex-col gap-6 px-8 pt-16" aria-busy="true" aria-label="Đang tải trang chủ">
        <Skeleton className="h-12 w-72" />
        <div className="grid min-h-0 flex-1 grid-cols-2 gap-6">
          <Skeleton className="rounded-3xl" />
          <Skeleton className="rounded-3xl" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex h-full items-center justify-center px-8">
        <p role="alert" className="text-sm text-muted-foreground">
          Không tải được trang chủ.{' '}
          <button type="button" className="text-foreground underline" onClick={() => void refetch()}>
            Thử lại
          </button>
        </p>
      </div>
    );
  }

  return (
    <HomeContent
      overview={data}
      user={session.user}
      onProfile={() => void navigate(ROUTES.profile)}
      onLogout={() => {
        logout();
        void navigate(ROUTES.login, { replace: true });
      }}
    />
  );
}

function HomeContent({
  overview,
  user,
  onProfile,
  onLogout,
}: {
  overview: HomeOverview;
  user: Session['user'];
  onProfile: () => void;
  onLogout: () => void;
}) {
  const update = useUpdatePreview(overview);
  const [clientStage, setClientStage] = useState<ClientStage>('closed');
  const busyUpdate = ['checking', 'downloading', 'verifying', 'installing'].includes(update.stage);
  const launchBlocked =
    busyUpdate ||
    update.installedVersion === null ||
    update.stage === 'mandatory' ||
    (update.releaseMandatory && ['download-error', 'checksum-error'].includes(update.stage)) ||
    clientStage !== 'closed';

  useEffect(() => {
    if (clientStage !== 'launching') return;
    const timer = window.setTimeout(() => setClientStage('running'), 1200);
    return () => window.clearTimeout(timer);
  }, [clientStage]);

  let launchHint = 'Bản mô phỏng trên máy đã sẵn sàng.';
  if (update.installedVersion === null) launchHint = 'Cần cài bản mô phỏng trên máy trước.';
  else if (update.stage === 'mandatory') launchHint = 'Bản cập nhật bắt buộc chưa được cài.';
  else if (busyUpdate) launchHint = 'Hãy đợi kiểm tra hoặc cập nhật hoàn tất.';
  else if (
    update.releaseMandatory &&
    (update.stage === 'download-error' || update.stage === 'checksum-error')
  )
    launchHint = 'Cập nhật chưa hoàn tất. Hãy thử lại.';
  else if (clientStage === 'launching') launchHint = 'Đang chờ Simulation Client mở trên máy.';
  else if (clientStage === 'running') launchHint = 'Chỉ mở một phiên mô phỏng tại một thời điểm.';

  return (
    <div className="h-full overflow-y-auto px-4 pt-10 pb-4">
      <div className="relative isolate mx-auto flex min-h-[600px] max-w-[1500px] flex-col overflow-hidden rounded-[2rem] border border-white/[0.06] bg-background">
        <img
          src={MEDIA.nextExercise}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 -z-10 size-full animate-[kenburns_30s_ease-in-out_infinite_alternate] object-cover object-center opacity-70"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-background/95 via-background/85 to-background/70" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-background/95 via-transparent to-background/45" />

        <header className="flex flex-wrap items-center justify-between gap-3 px-7 pt-5">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-brand uppercase">AGVS · Launcher</p>
            <p className="mt-1 text-sm text-muted-foreground">Trang chủ mô phỏng</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="mr-2 flex items-center gap-3">
              <div className="text-right leading-tight">
                <strong className="block text-sm">{user.fullName}</strong>
                <span className="text-xs text-muted-foreground">{ROLE_LABEL[user.role]}</span>
              </div>
              <Avatar className="size-10 ring-1 ring-white/15">
                <AvatarFallback>{initialsOf(user.fullName)}</AvatarFallback>
              </Avatar>
            </div>
            <Button type="button" variant="secondary" size="sm" onClick={onProfile}>
              <UserRound /> Hồ sơ
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={onLogout}>
              <LogOut /> Đăng xuất
            </Button>
          </div>
        </header>

        <div className="grid flex-1 gap-5 px-7 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.88fr)]">
          <div className="flex min-w-0 flex-col justify-between gap-4">
            <section className="max-w-xl pt-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/10 px-3 py-1.5 text-xs font-semibold text-brand">
                <span className="size-1.5 rounded-full bg-brand" /> MÔ PHỎNG PHƯƠNG TIỆN MẶT ĐẤT
              </span>
              <h1 className="mt-4 text-5xl leading-[0.98] font-bold tracking-tight uppercase xl:text-6xl">
                Sẵn sàng
                <br />
                vào mô phỏng.
              </h1>
              <p className="mt-4 max-w-md text-sm leading-6 text-foreground/75">
                {user.role === 'Trainee'
                  ? 'Tiếp tục các bài tập được giao và luyện tập trong Simulation Client.'
                  : 'Mở mô phỏng để trình diễn hoặc chạy thử bài của bạn.'}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  size="lg"
                  disabled={launchBlocked}
                  onClick={() => setClientStage('launching')}
                  className="min-w-56"
                >
                  <Play />
                  {clientStage === 'launching'
                    ? 'Đang mở mô phỏng…'
                    : clientStage === 'running'
                      ? 'Mô phỏng đang chạy'
                      : 'Vào mô phỏng'}
                  <ArrowRight />
                </Button>
                <span className="max-w-56 text-xs leading-5 text-muted-foreground">{launchHint}</span>
              </div>
            </section>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-card/75 p-4 backdrop-blur-md">
                {user.role === 'Trainee' ? (
                  <>
                    <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                      BÀI ĐƯỢC GIAO
                    </p>
                    <p className="mt-2 text-2xl font-semibold tabular-nums">
                      {overview.assignments.openCount} bài đang mở
                    </p>
                    {overview.assignments.nearest && (
                      <p className="mt-2 text-xs leading-5 text-foreground/70">
                        Gần nhất: {overview.assignments.nearest.title}
                        <br />
                        {overview.assignments.nearest.className} · Hạn{' '}
                        {formatDateTime(overview.assignments.nearest.dueAt)}
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                      KHÔNG GIAN LÀM VIỆC
                    </p>
                    <p className="mt-2 text-lg font-semibold">Trình diễn & chạy thử</p>
                    <p className="mt-2 text-xs leading-5 text-foreground/70">
                      Các bài đã duyệt sẽ hiển thị trong Simulation Client theo vai trò của bạn.
                    </p>
                  </>
                )}
              </div>
              <div className="rounded-2xl border border-white/10 bg-card/75 p-4 backdrop-blur-md">
                <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  TRẠNG THÁI MÔ PHỎNG
                </p>
                <p className="mt-2 text-lg font-semibold">
                  {clientStage === 'running'
                    ? 'Đang chạy'
                    : clientStage === 'launching'
                      ? 'Đang mở mô phỏng…'
                      : 'Chưa mở'}
                </p>
                <p className="mt-2 text-xs leading-5 text-foreground/70">
                  {clientStage === 'running'
                    ? 'Hoạt động: Huấn luyện · Bài: Đẩy lùi A320 · Giai đoạn: Bước 2/5'
                    : clientStage === 'launching'
                      ? 'Đang chờ Simulation Client xuất hiện trên máy.'
                      : 'Chưa có phiên mô phỏng nào trên máy.'}
                </p>
              </div>
            </div>
          </div>

          <UpdateStatusCard overview={overview} update={update} />
        </div>

        {import.meta.env.DEV && (
          <div className="flex flex-wrap items-center gap-3 border-t border-white/10 bg-background/80 px-7 py-2.5 text-xs">
            <Settings2 className="size-4 text-brand" />
            <span className="font-semibold">Thử giao diện (chỉ bản dev)</span>
            <label htmlFor="update-preview" className="text-muted-foreground">
              Cập nhật
            </label>
            <select
              id="update-preview"
              value={update.stage}
              onChange={(event) => update.setPreviewStage(event.target.value as UpdateStage)}
              className="rounded-lg border border-input bg-card px-2 py-1 text-foreground"
            >
              {PREVIEW_STAGES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="ml-auto text-muted-foreground underline hover:text-foreground"
              onClick={() => setClientStage(clientStage === 'closed' ? 'running' : 'closed')}
            >
              {clientStage === 'closed' ? 'Giả lập đang chạy' : 'Đặt mô phỏng về chưa mở'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
