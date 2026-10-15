import { Link } from 'react-router';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ROUTES } from '@/shared/constants/routes';
import { formatMinutes } from '@/shared/lib/format';
import { cn } from '@/shared/lib/utils';

import type { DayActivity } from '../types';

/** Cột phút luyện tập từng ngày trong tuần; hôm nay tô màu nhấn. */
export function WeeklyActivityCard({ week, initials }: { week: DayActivity[]; initials: string }) {
  const max = Math.max(60, ...week.map((d) => d.minutes));
  const total = week.reduce((sum, d) => sum + d.minutes, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Hoạt động tuần</CardTitle>
        <span className="text-xs text-muted-foreground">{formatMinutes(total)}</span>
      </CardHeader>
      <CardContent className="flex items-end gap-5">
        <Avatar className="size-14 ring-2 ring-brand/40">
          <AvatarFallback className="text-base">{initials}</AvatarFallback>
        </Avatar>
        <ul
          className="flex h-24 flex-1 items-end justify-between gap-2"
          aria-label="Phút luyện tập theo ngày"
        >
          {week.map((d) => (
            <li key={d.day} className="flex h-full flex-1 flex-col items-center gap-1.5">
              <span className="relative w-full max-w-4 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                <span
                  className={cn(
                    'absolute inset-x-0 bottom-0 origin-bottom animate-[growbar_0.9s_var(--ease-out-expo)_both] rounded-full',
                    d.isToday ? 'bg-brand' : 'bg-brand/45',
                  )}
                  style={{ height: `${Math.max(d.minutes ? 10 : 0, (d.minutes / max) * 100)}%` }}
                />
              </span>
              <span
                className={cn(
                  'text-[0.6875rem]',
                  d.isToday ? 'font-semibold text-foreground' : 'text-muted-foreground',
                )}
              >
                {d.day}
              </span>
              <span className="sr-only">{formatMinutes(d.minutes)}</span>
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter>
        <Button asChild variant="secondary" size="sm" className="w-full">
          <Link to={ROUTES.results}>Xem toàn bộ hoạt động</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
