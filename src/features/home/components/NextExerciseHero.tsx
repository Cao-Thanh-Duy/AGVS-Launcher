import { BookOpen } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { NightIcon, PlayIcon, RainIcon, TugIcon } from '@/shared/icons/AgvsIcons';
import { formatDayMonth } from '@/shared/lib/format';

import type { Condition, NextExercise } from '../types';

const CONDITION_LABEL: Record<Condition, string> = {
  day: 'Ngày',
  night: 'Đêm',
  clear: 'Trời quang',
  rain: 'Mưa',
  fog: 'Sương mù',
};

const CONDITION_ICON: Partial<Record<Condition, typeof NightIcon>> = { night: NightIcon, rain: RainIcon };

/** Khối chính của Home: bài tiếp theo với tên bài chữ lớn và nút vào mô phỏng. */
export function NextExerciseHero({ exercise, onPlay }: { exercise: NextExercise; onPlay: () => void }) {
  return (
    <section aria-labelledby="next-title" className="flex max-w-[640px] flex-col gap-6">
      <span className="animate-in text-xs font-semibold tracking-[0.2em] text-foreground/70 uppercase duration-700 fade-in-0 slide-in-from-left-4">
        Bài tiếp theo · Hạn {formatDayMonth(exercise.dueAt)}
      </span>

      <h1
        id="next-title"
        className="animate-in text-[5.5rem] leading-[0.92] font-bold tracking-[-0.04em] uppercase delay-100 duration-700 fade-in-0 fill-mode-backwards slide-in-from-bottom-6"
      >
        {exercise.title}
      </h1>

      <div className="flex animate-in flex-wrap gap-2 delay-200 duration-700 fade-in-0 fill-mode-backwards slide-in-from-bottom-4">
        {exercise.conditions.map((c) => {
          const Icon = CONDITION_ICON[c];
          return (
            <Badge key={c}>
              {Icon && <Icon />}
              {CONDITION_LABEL[c]}
            </Badge>
          );
        })}
        <Badge variant="brand">
          <TugIcon />
          {exercise.vehicle}
        </Badge>
        <Badge>{exercise.route}</Badge>
      </div>

      <div className="mt-2 flex animate-in items-center gap-3 delay-300 duration-700 fade-in-0 fill-mode-backwards slide-in-from-bottom-4">
        <Button size="lg" onClick={onPlay} className="pl-2.5">
          <span className="grid size-9 place-items-center rounded-full bg-background text-foreground">
            <PlayIcon className="size-4 translate-x-px" />
          </span>
          Vào mô phỏng
        </Button>
        <Button variant="glass" size="lg">
          <BookOpen />
          Xem hướng dẫn
        </Button>
      </div>
    </section>
  );
}
