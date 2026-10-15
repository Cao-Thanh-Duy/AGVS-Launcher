import { CheckCircle2 } from 'lucide-react';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { MEDIA } from '@/shared/constants/media';
import { PackageCheckIcon } from '@/shared/icons/AgvsIcons';

import { useHomeOverview } from '../api/homeApi';
import { NextExerciseHero } from '../components/NextExerciseHero';
import { RecentScenariosCard } from '../components/RecentScenariosCard';
import { StatsCard } from '../components/StatsCard';
import { WeeklyActivityCard } from '../components/WeeklyActivityCard';

function initialsOf(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  return ((parts.at(-2)?.[0] ?? '') + (parts.at(-1)?.[0] ?? '')).toUpperCase();
}

/**
 * Home: một khung ảnh lớn bo góc. Trên cùng là trạng thái bản mô phỏng + học viên, giữa là bài tiếp theo,
 * dưới là 3 thẻ (hoạt động tuần, thống kê, kịch bản gần đây) nổi trên phần ảnh đã làm tối.
 */
export function HomePage() {
  const { data, isPending, isError, refetch } = useHomeOverview();

  return (
    <div className="flex h-full flex-col px-4 pt-10 pb-4">
      <div className="relative isolate flex min-h-0 flex-1 flex-col overflow-hidden rounded-[2rem] ring-1 ring-white/[0.06]">
        <img
          src={MEDIA.nextExercise}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 -z-10 size-full animate-[kenburns_30s_ease-in-out_infinite_alternate] object-cover object-[65%_center]"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-background/95 via-background/55 to-background/10" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-background/40 to-transparent" />

        {/* Trên cùng: trạng thái bản mô phỏng + học viên */}
        <header className="flex items-center justify-end gap-4 px-8 pt-6">
          {data && (
            <>
              <span className="flex items-center gap-2.5 rounded-full bg-black/35 py-1.5 pr-4 pl-1.5 text-xs backdrop-blur-md">
                <span className="grid size-7 place-items-center rounded-full bg-white/10 text-base text-ok">
                  <PackageCheckIcon />
                </span>
                <span>
                  <span className="font-semibold">Bản mô phỏng {data.simulator.version}</span>
                  <span className="text-foreground/60"> · </span>
                  <span className="inline-flex items-center gap-1 text-ok">
                    <CheckCircle2 className="size-3.5" />
                    Đã cập nhật
                  </span>
                </span>
              </span>
              <span className="flex items-center gap-3">
                <span className="text-right leading-tight">
                  <span className="block text-sm font-semibold">{data.trainee.fullName}</span>
                  <span className="block text-xs text-foreground/60">
                    Học viên · {data.trainee.className}
                  </span>
                </span>
                <span className="relative">
                  <Avatar className="size-11 ring-2 ring-white/15">
                    <AvatarFallback>{initialsOf(data.trainee.fullName)}</AvatarFallback>
                  </Avatar>
                  <span className="absolute right-0 bottom-0 size-3 rounded-full border-2 border-background bg-ok" />
                </span>
              </span>
            </>
          )}
        </header>

        {/* Giữa: bài tiếp theo */}
        <div className="flex flex-1 items-center px-12">
          {isPending && (
            <div className="flex w-full max-w-[560px] flex-col gap-5" aria-busy="true" aria-label="Đang tải">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-36 w-full" />
              <Skeleton className="h-8 w-80" />
              <Skeleton className="h-14 w-72 rounded-full" />
            </div>
          )}
          {isError && (
            <p role="alert" className="text-sm text-muted-foreground">
              Không tải được bài tập.{' '}
              <button type="button" className="text-foreground underline" onClick={() => void refetch()}>
                Thử lại
              </button>
            </p>
          )}
          {data && (
            <NextExerciseHero
              exercise={data.next}
              // CB-3.1 chưa nối Rust: task sau gọi invoke('launch_simulator', { exerciseId })
              onPlay={() => undefined}
            />
          )}
        </div>

        {/* Dưới: 3 thẻ */}
        <div className="grid grid-cols-3 gap-4 px-6 pb-6">
          {data ? (
            <>
              <div className="h-full animate-in delay-300 duration-700 fade-in-0 fill-mode-backwards slide-in-from-bottom-6">
                <WeeklyActivityCard week={data.week} initials={initialsOf(data.trainee.fullName)} />
              </div>
              <div className="h-full animate-in delay-[400ms] duration-700 fade-in-0 fill-mode-backwards slide-in-from-bottom-6">
                <StatsCard stats={data.stats} />
              </div>
              <div className="h-full animate-in delay-500 duration-700 fade-in-0 fill-mode-backwards slide-in-from-bottom-6">
                <RecentScenariosCard items={data.recent} />
              </div>
            </>
          ) : (
            Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-[232px] rounded-3xl" />)
          )}
        </div>
      </div>
    </div>
  );
}
