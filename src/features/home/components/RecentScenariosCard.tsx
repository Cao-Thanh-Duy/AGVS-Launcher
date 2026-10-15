import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ROUTES } from '@/shared/constants/routes';
import { cn } from '@/shared/lib/utils';

import type { RecentScenario } from '../types';

/** 3 kịch bản tập gần nhất: ảnh nhỏ, tên, điểm (xanh = đạt, cam = chưa đạt). */
export function RecentScenariosCard({ items }: { items: RecentScenario[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Kịch bản gần đây</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="grid grid-cols-3 gap-3">
          {items.map((s) => (
            <li key={s.id} className="group flex flex-col items-center gap-2 text-center">
              <span className="relative block aspect-square w-full overflow-hidden rounded-2xl ring-1 ring-white/10">
                <img
                  src={s.image}
                  alt=""
                  className="size-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <span
                  className={cn(
                    'absolute top-1.5 right-1.5 rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold tabular-nums backdrop-blur-md',
                    s.passed ? 'bg-ok/20 text-ok' : 'bg-brand/25 text-brand',
                  )}
                >
                  {s.score}
                  <span className="sr-only">{s.passed ? ' điểm, đạt' : ' điểm, chưa đạt'}</span>
                </span>
              </span>
              <span className="text-[0.6875rem] font-semibold tracking-[0.06em] uppercase">{s.title}</span>
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter>
        <Button asChild variant="secondary" size="sm" className="w-full">
          <Link to={ROUTES.assignments}>Xem bài được giao</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
