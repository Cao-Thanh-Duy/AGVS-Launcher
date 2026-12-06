import { FlaskConical, TriangleAlert, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';

import { Skeleton } from '@/components/ui/skeleton';
import { ROLE_LABEL, useAuth, type Session } from '@/features/auth';
import { MEDIA } from '@/shared/constants/media';
import { ROUTES } from '@/shared/constants/routes';
import { useServerStatus } from '@/shared/hooks/useServerStatus';
import { formatDayMonth, formatMegabytes } from '@/shared/lib/format';

import { useHomeOverview } from '../api/homeApi';
import { AssignmentsPanel, type PanelItem } from '../components/AssignmentsPanel';
import { ConditionToggle } from '../components/ConditionToggle';
import { HeroStage, type StageSlide } from '../components/HeroStage';
import { HomeHeader, type Notice } from '../components/HomeHeader';
import { LaunchControl } from '../components/LaunchControl';
import { SystemPanel } from '../components/SystemPanel';
import { describeStatus, useClientSession } from '../hooks/useClientSession';
import { useUpdate } from '../hooks/useClientUpdate';
import type { AssignmentItem, HomeOverview, StageCondition, UpdateStage } from '../types';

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

// Giảng viên / quản lý không có bài được giao: sân khấu giới thiệu các phương tiện để trình diễn.
const SHOWCASE: StageSlide[] = [
  {
    key: 'show-pushback',
    eyebrow: 'Trình diễn & chạy thử',
    title: 'Đẩy lùi A320',
    subtitle: 'BLISS-FOX F16D đẩy tàu bay bằng towbar theo quy trình PB-01',
    chips: ['F16D', 'A320 · 64 tấn'],
    image: MEDIA.vehicles.pushbackA320,
    imageAlt: 'Xe kéo F16D đẩy lùi máy bay A320',
    fit: 'wide',
  },
  {
    key: 'show-f16d',
    eyebrow: 'Phương tiện',
    title: 'BLISS-FOX F16D',
    subtitle: 'Xe kéo đẩy tàu bay dùng towbar',
    chips: ['Towbar', '3 chế độ lái'],
    image: MEDIA.vehicles.f16dSide,
    imageAlt: 'Xe kéo BLISS-FOX F16D',
    fit: 'vehicle',
  },
  {
    key: 'show-f4d',
    eyebrow: 'Phương tiện',
    title: 'BLISS-FOX F4D',
    subtitle: 'Xe đầu kéo đoàn dolly hành lý',
    chips: ['Đầu kéo', 'Dolly'],
    image: MEDIA.vehicles.f4dSide,
    imageAlt: 'Xe đầu kéo BLISS-FOX F4D',
    fit: 'tall',
  },
];

function slideOf(item: AssignmentItem, index: number): StageSlide {
  const image = item.aircraft
    ? MEDIA.vehicles.pushbackA320
    : item.vehicle === 'F4D'
      ? MEDIA.vehicles.f4dSide
      : MEDIA.vehicles.f16dSide;
  const label = index === 0 ? 'Bài tiếp theo' : 'Bài được giao';
  return {
    key: item.id,
    eyebrow: item.dueAt ? `${label} · Hạn ${formatDayMonth(item.dueAt)}` : label,
    title: item.title,
    subtitle: metaOf(item, true) || 'Bài được giảng viên giao trong lớp',
    chips: [item.vehicle, item.aircraft, item.className].filter((c): c is string => Boolean(c)),
    image,
    imageAlt: item.vehicle
      ? `Xe ${item.vehicle}${item.aircraft ? ' đẩy lùi máy bay' : ''}`
      : 'Phương tiện mặt đất AGVS',
    fit: item.aircraft ? 'wide' : item.vehicle === 'F4D' ? 'tall' : 'vehicle',
  };
}

/** "PB-01 · lớp K18-01 · xe kéo BLISS-FOX F16D" — bỏ phần Backend chưa trả. */
function metaOf(item: AssignmentItem, long = false) {
  return [
    item.scenarioCode,
    item.className && `lớp ${item.className}`,
    item.vehicle && (long ? `xe kéo BLISS-FOX ${item.vehicle}` : item.vehicle),
  ]
    .filter(Boolean)
    .join(' · ');
}

function initialsOf(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  return ((parts.at(-2)?.[0] ?? '') + (parts.at(-1)?.[0] ?? '')).toUpperCase();
}

export function HomePage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const { data, isPending, isError, refetch } = useHomeOverview();

  if (!session) return null;

  if (isPending) {
    return (
      <div
        className="flex h-full flex-col gap-[18px] py-5 pr-5"
        aria-busy="true"
        aria-label="Đang tải trang chủ"
      >
        <Skeleton className="h-14 w-full rounded-full" />
        <div className="flex min-h-0 flex-1 gap-3.5">
          <Skeleton className="flex-1 rounded-[28px]" />
          <div className="flex w-[300px] flex-col gap-3.5">
            <Skeleton className="flex-1 rounded-[28px]" />
            <Skeleton className="h-44 rounded-[28px]" />
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex h-full items-center justify-center px-8">
        <p role="alert" className="text-sm text-muted-foreground">
          Không tải được trang chủ.{' '}
          <button
            type="button"
            className="font-semibold text-foreground underline"
            onClick={() => void refetch()}
          >
            Thử lại
          </button>
        </p>
      </div>
    );
  }

  return <HomeContent overview={data} user={session.user} onProfile={() => void navigate(ROUTES.profile)} />;
}

function HomeContent({
  overview,
  user,
  onProfile,
}: {
  overview: HomeOverview;
  user: Session['user'];
  onProfile: () => void;
}) {
  const update = useUpdate(overview);
  const session = useClientSession();
  const clientStage = session.stage;
  const server = useServerStatus();
  const [condition, setCondition] = useState<StageCondition>('day');
  const [active, setActive] = useState(0);
  const [query, setQuery] = useState('');
  const isTrainee = user.role === 'TRAINEE';

  const slides = useMemo(
    () =>
      isTrainee && overview.assignments.items.length > 0
        ? overview.assignments.items.map(slideOf)
        : // Học viên chưa có bài: vẫn giới thiệu phương tiện nhưng nói rõ là chưa được giao bài
          SHOWCASE.map((s) => (isTrainee ? { ...s, eyebrow: 'Chưa có bài được giao' } : s)),
    [isTrainee, overview.assignments.items],
  );

  const panelItems: PanelItem[] = useMemo(() => {
    const all: PanelItem[] = isTrainee
      ? overview.assignments.items.map((item) => ({
          key: item.id,
          title: item.title,
          meta: metaOf(item) || 'Bài được giao',
          badge: item.dueAt ? formatDayMonth(item.dueAt) : 'Không hạn',
        }))
      : SHOWCASE.map((s) => ({ key: s.key, title: s.title, meta: s.subtitle, badge: s.chips[0] ?? '' }));
    const q = query.trim().toLowerCase();
    return q ? all.filter((i) => `${i.title} ${i.meta}`.toLowerCase().includes(q)) : all;
  }, [isTrainee, overview.assignments.items, query]);

  const busyUpdate = ['checking', 'downloading', 'verifying', 'installing'].includes(update.stage);
  // Nút chính chỉ thành "Vào mô phỏng" khi bản trên máy đã mới nhất (Duy chốt 13/11: gộp Cập nhật vào nút Play)
  // Mô phỏng đang chạy: nút vẫn bấm được để đưa cửa sổ mô phỏng lên trước (SRS 3.8.2, LCH-09)
  const launchBlocked =
    clientStage === 'launching' || (clientStage === 'closed' && update.stage !== 'up-to-date');

  let launchHint = 'Sẵn sàng vào mô phỏng';
  if (update.stage === 'no-release') launchHint = 'Chưa có bản phát hành';
  else if (update.installedVersion === null) launchHint = 'Cần cài bản mô phỏng trước';
  else if (update.stage === 'mandatory' || update.stage === 'optional')
    launchHint = 'Cập nhật bản mới để vào';
  else if (busyUpdate) launchHint = 'Đợi cập nhật hoàn tất';
  else if (
    update.releaseMandatory &&
    (update.stage === 'download-error' || update.stage === 'checksum-error')
  )
    launchHint = 'Cập nhật chưa xong, hãy thử lại';
  else if (clientStage === 'launching') launchHint = 'Đang chờ Simulation Client mở';
  else if (clientStage === 'running')
    launchHint = describeStatus(session.status) ?? 'Mỗi lần chỉ mở một phiên';

  const notices: Notice[] = [];
  if (!server.online)
    notices.push({
      key: 'offline',
      title: 'Mất kết nối máy chủ',
      detail: 'Kiểm tra mạng rồi thử lại.',
      tone: 'error',
    });
  if (update.stage === 'mandatory' || update.stage === 'optional')
    notices.push({
      key: `update-${update.stage}`,
      title: `Có bản mô phỏng ${overview.publishedVersion ?? ''}`,
      detail: `${formatMegabytes(overview.packageSizeBytes)} · cập nhật để vào mô phỏng`,
      tone: 'warn',
    });
  const nearest = isTrainee ? overview.assignments.items[0] : undefined;
  if (nearest)
    notices.push({
      key: `due-${nearest.id}`,
      title: nearest.dueAt ? `${nearest.title} hết hạn ${formatDayMonth(nearest.dueAt)}` : nearest.title,
      detail: metaOf(nearest) || 'Bài được giao',
      tone: 'neutral',
    });

  return (
    <div className="relative flex h-full flex-col gap-[18px] pt-5 pr-5 pb-4">
      <HomeHeader
        query={query}
        onQuery={setQuery}
        searchPlaceholder={isTrainee ? 'Tìm bài được giao…' : 'Tìm phương tiện…'}
        notices={notices}
        user={{
          fullName: user.fullName,
          roleLabel: ROLE_LABEL[user.role],
          initials: initialsOf(user.fullName),
        }}
        onProfile={onProfile}
      />

      {session.error && (
        <p
          role="alert"
          className="-mb-2 flex animate-in items-center gap-3 rounded-full bg-destructive-soft py-2 pr-2 pl-4 text-sm text-destructive duration-300 fade-in-0 slide-in-from-top-2"
        >
          <TriangleAlert className="size-4 shrink-0" />
          <span className="flex-1">{session.error}</span>
          <button
            type="button"
            aria-label="Đóng thông báo"
            onClick={session.dismissError}
            className="grid size-7 place-items-center rounded-full hover:bg-destructive/10"
          >
            <X className="size-4" />
          </button>
        </p>
      )}

      <div className="flex min-h-0 flex-1 gap-3.5">
        <div className="flex min-w-0 flex-1 animate-[rise_.8s_var(--ease-out-expo)_.05s_both]">
          <HeroStage
            slides={slides}
            active={Math.min(active, slides.length - 1)}
            onActiveChange={setActive}
            condition={condition}
            footer={
              <div className="relative flex flex-wrap items-end justify-between gap-4">
                <ConditionToggle value={condition} onChange={setCondition} />
                <LaunchControl
                  overview={overview}
                  update={update}
                  clientStage={clientStage}
                  launchBlocked={launchBlocked}
                  launchHint={launchHint}
                  onLaunch={() => session.launch()}
                />
              </div>
            }
          />
        </div>

        <aside className="flex w-[300px] shrink-0 flex-col gap-3.5">
          <AssignmentsPanel
            count={isTrainee ? overview.assignments.openCount : SHOWCASE.length}
            label={isTrainee ? 'Bài được giao' : 'Phương tiện trình diễn'}
            items={panelItems}
            activeKey={slides[active]?.key}
            onSelect={(key) => {
              const index = slides.findIndex((s) => s.key === key);
              if (index >= 0) setActive(index);
            }}
            emptyText={query ? `Không có bài khớp “${query}”.` : 'Chưa có bài nào đang mở.'}
          />
          <SystemPanel
            overview={overview}
            update={update}
            server={server}
            clientStage={clientStage}
            launchHint={launchHint}
          />
        </aside>
      </div>

      {import.meta.env.DEV && (
        <div className="absolute bottom-1 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full bg-primary/85 px-3 py-1 text-[11px] text-primary-foreground opacity-30 backdrop-blur transition-opacity hover:opacity-100">
          <FlaskConical className="size-3.5" />
          <span className="font-semibold">Thử (dev)</span>
          <select
            aria-label="Trạng thái cập nhật"
            value={update.stage}
            onChange={(event) => update.setPreviewStage(event.target.value as UpdateStage)}
            className="rounded-full bg-white/15 px-2 py-0.5"
          >
            {PREVIEW_STAGES.map((item) => (
              <option key={item.value} value={item.value} className="text-foreground">
                {item.label}
              </option>
            ))}
          </select>
          <button type="button" className="underline" onClick={session.toggleDemo}>
            {clientStage === 'closed' ? 'Giả lập đang chạy' : 'Về chưa mở'}
          </button>
        </div>
      )}
    </div>
  );
}
