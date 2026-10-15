import { TrendingUp } from 'lucide-react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ROUTES } from '@/shared/constants/routes';
import { formatDecimal } from '@/shared/lib/format';

import type { HomeOverview } from '../types';

/** Hai ô số liệu chính: điểm trung bình (kèm xu hướng) và số bài đạt. */
export function StatsCard({ stats }: { stats: HomeOverview['stats'] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Thống kê của bạn</CardTitle>
        <span className="text-xs text-muted-foreground">{formatDecimal(stats.hours)} giờ tập</span>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-3">
        <Tile label="Điểm trung bình">
          {stats.averageScore}
          <span className="ml-1.5 inline-flex items-center gap-0.5 text-xs font-medium text-ok">
            <TrendingUp className="size-3.5" />+{stats.scoreDelta}
          </span>
        </Tile>
        <Tile label="Bài đạt">
          {stats.passed}
          <span className="text-lg text-muted-foreground">/{stats.assigned}</span>
        </Tile>
      </CardContent>
      <CardFooter>
        <Button asChild variant="secondary" size="sm" className="w-full">
          <Link to={ROUTES.results}>Xem kết quả</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}

function Tile({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col justify-between gap-2 rounded-2xl bg-white/[0.04] px-4 py-3.5">
      <span className="flex items-baseline text-[2rem] leading-none font-semibold tracking-tight tabular-nums">
        {children}
      </span>
      <span className="text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">{label}</span>
    </div>
  );
}
