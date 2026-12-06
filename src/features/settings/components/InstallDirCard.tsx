import {
  CircleCheck,
  ExternalLink,
  FolderCog,
  FolderOpen,
  HardDrive,
  Layers,
  LoaderCircle,
  RotateCcw,
  Trash2,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { toApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusPill } from '@/shared/components/StatusPill';
import { formatBytes } from '@/shared/lib/format';
import { inTauri } from '@/shared/lib/tauri';
import { cn } from '@/shared/lib/utils';

import {
  openInstallDir,
  pickInstallDir,
  useChangeInstallDir,
  useInstallDir,
  useUninstallClient,
} from '../api/settingsApi';
import type { InstallDirInfo } from '../types';

// Bản cài ~1,2 GB + gói tải về khi cập nhật: dưới mức này thì cảnh báo ổ sắp đầy
const LOW_SPACE_BYTES = 5 * 1024 * 1024 * 1024;

/** Đích đang chờ xác nhận: đường dẫn mới, hoặc về mặc định (path = null). */
interface Pending {
  path: string | null;
  display: string;
}

function messageOf(failure: unknown, fallback = 'Không đổi được thư mục cài. Hãy thử lại.') {
  return toApiError(failure)?.message ?? fallback;
}

/** Thẻ Cài đặt ▸ Thư mục cài bản mô phỏng: xem đường dẫn, dung lượng, mở Explorer, đổi / về mặc định (LCH-04), gỡ (LCH-06). */
export function InstallDirCard() {
  const { data, isPending, isError, refetch } = useInstallDir();

  return (
    <section
      aria-labelledby="install-dir-title"
      className="flex animate-[rise_.8s_var(--ease-out-expo)_.05s_both] flex-col gap-4 rounded-[28px] bg-card p-5"
    >
      <header className="flex items-center gap-3">
        <span className="grid size-[38px] shrink-0 place-items-center rounded-full bg-secondary">
          <FolderCog className="size-[17px] stroke-[1.8]" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <h2 id="install-dir-title" className="text-base font-bold">
            Thư mục cài bản mô phỏng
          </h2>
          <span className="text-xs text-muted-foreground">
            Nơi Launcher tải và cài Simulation Client. Đổi sang ổ còn nhiều chỗ trống nếu ổ C sắp đầy.
          </span>
        </span>
        {data && <StatusPill tone="neutral">{data.isDefault ? 'Mặc định' : 'Thư mục tự chọn'}</StatusPill>}
      </header>

      {isPending && (
        <div className="flex flex-col gap-3" aria-busy="true" aria-label="Đang đọc thư mục cài">
          <Skeleton className="h-12 rounded-2xl" />
          <Skeleton className="h-16 rounded-2xl" />
        </div>
      )}
      {isError && (
        <p role="alert" className="text-sm text-muted-foreground">
          Không đọc được thư mục cài.{' '}
          <button
            type="button"
            className="font-semibold text-foreground underline"
            onClick={() => void refetch()}
          >
            Thử lại
          </button>
        </p>
      )}
      {data && <InstallDirBody info={data} />}
    </section>
  );
}

function InstallDirBody({ info }: { info: InstallDirInfo }) {
  const change = useChangeInstallDir();
  const uninstall = useUninstallClient();
  const [pending, setPending] = useState<Pending | null>(null);
  const [askUninstall, setAskUninstall] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const busy = change.isPending || uninstall.isPending;
  const lowSpace = info.freeBytes !== null && info.freeBytes < LOW_SPACE_BYTES;

  const reset = () => {
    setError(null);
    setDone(null);
    setPending(null);
    setAskUninstall(false);
  };

  const choose = () => {
    reset();
    pickInstallDir()
      .then((path) => {
        if (path) setPending({ path, display: path });
      })
      .catch((failure: unknown) => setError(messageOf(failure)));
  };

  const confirm = () => {
    if (!pending) return;
    setError(null);
    change.mutate(pending.path, {
      onSuccess: () => {
        setPending(null);
        setDone('Đã đổi thư mục cài.');
      },
      onError: (failure) => setError(messageOf(failure)),
    });
  };

  const confirmUninstall = () => {
    const freed = formatBytes(info.usedBytes);
    setError(null);
    uninstall.mutate(undefined, {
      onSuccess: () => {
        setAskUninstall(false);
        setDone(`Đã gỡ bản mô phỏng, giải phóng ${freed}. Muốn tập lại thì vào Trang chủ bấm Tải.`);
      },
      onError: (failure) => setError(messageOf(failure, 'Không gỡ được bản mô phỏng. Hãy thử lại.')),
    });
  };

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <span className="pl-1 text-xs font-semibold text-muted-foreground">Đang cài tại</span>
        <p className="rounded-2xl bg-secondary px-4 py-3 font-mono text-[13px] break-all">{info.path}</p>
      </div>

      <dl className="grid grid-cols-3 gap-2">
        <Stat icon={Layers} label="Bản đang cài">
          {info.installedVersion ? <span className="font-mono">{info.installedVersion}</span> : 'Chưa cài'}
        </Stat>
        <Stat icon={FolderOpen} label="Dung lượng">
          {formatBytes(info.usedBytes)}
        </Stat>
        <Stat icon={HardDrive} label="Ổ đĩa còn trống" warn={lowSpace}>
          {info.freeBytes === null ? '—' : formatBytes(info.freeBytes)}
          {lowSpace && <span className="ml-1 text-xs font-semibold">· sắp đầy</span>}
        </Stat>
      </dl>

      {pending && (
        <div
          role="group"
          aria-label="Xác nhận đổi thư mục cài"
          className="flex animate-in flex-col gap-3 rounded-2xl bg-secondary p-4 duration-300 fade-in-0 slide-in-from-top-2"
        >
          <p className="text-sm leading-relaxed">
            {pending.path === null ? 'Đưa về thư mục mặc định:' : 'Thư mục cài mới:'}{' '}
            <span className="font-mono text-[13px] break-all">{pending.display}</span>
          </p>
          <p className="text-xs text-muted-foreground">
            {info.installedVersion
              ? `Bản mô phỏng ${info.installedVersion} (${formatBytes(info.usedBytes)}) sẽ được chuyển sang. Khác ổ đĩa thì mất vài phút, đừng tắt Launcher.`
              : 'Lần cài sau, bản mô phỏng sẽ được tải về thư mục này.'}
          </p>
          <div className="flex gap-2">
            <Button size="sm" onClick={confirm} disabled={busy}>
              {busy ? (
                <>
                  <LoaderCircle className="animate-spin" />
                  Đang chuyển…
                </>
              ) : info.installedVersion ? (
                'Chuyển sang đây'
              ) : (
                'Dùng thư mục này'
              )}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setPending(null)} disabled={busy}>
              Hủy
            </Button>
          </div>
        </div>
      )}

      {askUninstall && info.installedVersion && (
        <div
          role="group"
          aria-label="Xác nhận gỡ bản mô phỏng"
          className="flex animate-in flex-col gap-3 rounded-2xl bg-destructive-soft p-4 duration-300 fade-in-0 slide-in-from-top-2"
        >
          <p className="text-sm leading-relaxed font-semibold text-destructive">
            Gỡ bản mô phỏng <span className="font-mono">{info.installedVersion}</span> và giải phóng{' '}
            {formatBytes(info.usedBytes)}?
          </p>
          <p className="text-xs text-destructive/80">
            Không hoàn tác được. Muốn tập lại thì vào Trang chủ bấm Tải. Đăng nhập đã ghi nhớ và kết quả chưa
            gửi không bị xóa.
          </p>
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={confirmUninstall}
              disabled={busy}
              className="bg-destructive text-primary-foreground shadow-none hover:bg-destructive/90"
            >
              {uninstall.isPending ? (
                <>
                  <LoaderCircle className="animate-spin" />
                  Đang gỡ…
                </>
              ) : (
                'Gỡ bản mô phỏng'
              )}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setAskUninstall(false)} disabled={busy}>
              Hủy
            </Button>
          </div>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="flex animate-in items-center gap-2 rounded-full bg-destructive-soft px-4 py-2 text-sm text-destructive duration-300 fade-in-0 slide-in-from-top-2"
        >
          <TriangleAlert className="size-4 shrink-0" />
          {error}
        </p>
      )}
      {done && !error && (
        <p role="status" className="flex items-center gap-2 pl-1 text-sm text-ok">
          <CircleCheck className="size-4 shrink-0" />
          {done}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={choose} disabled={busy || !inTauri}>
          <FolderOpen />
          Đổi thư mục…
        </Button>
        <Button
          variant="secondary"
          disabled={busy || !inTauri}
          onClick={() => void openInstallDir().catch((failure: unknown) => setError(messageOf(failure)))}
        >
          <ExternalLink />
          Mở thư mục
        </Button>
        {!info.isDefault && (
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => {
              reset();
              setPending({ path: null, display: info.defaultPath });
            }}
          >
            <RotateCcw />
            Về mặc định
          </Button>
        )}
        {!inTauri && (
          <span className="text-xs text-muted-foreground">Đổi / mở / gỡ chỉ có trên app desktop.</span>
        )}
        {info.installedVersion && (
          <Button
            variant="ghost"
            disabled={busy || !inTauri}
            onClick={() => {
              reset();
              setAskUninstall(true);
            }}
            className="ml-auto text-destructive hover:bg-destructive-soft hover:text-destructive"
          >
            <Trash2 />
            Gỡ bản mô phỏng
          </Button>
        )}
      </div>
    </>
  );
}

function Stat({
  icon: Icon,
  label,
  warn = false,
  children,
}: {
  icon: LucideIcon;
  label: string;
  warn?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={cn('flex flex-col gap-1 rounded-2xl px-4 py-3', warn ? 'bg-warn-soft' : 'bg-secondary')}>
      <dt className={cn('flex items-center gap-1.5 text-xs', warn ? 'text-warn' : 'text-muted-foreground')}>
        <Icon className="size-3.5" />
        {label}
      </dt>
      <dd className={cn('text-sm font-bold', warn && 'text-warn')}>{children}</dd>
    </div>
  );
}
