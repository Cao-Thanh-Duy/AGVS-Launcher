import { useEffect, useState } from 'react';

import { cn } from '@/shared/lib/utils';

export interface PanelItem {
  key: string;
  title: string;
  meta: string;
  badge: string;
}

/** Số đếm chạy từ 0 lên khi vào màn. */
function useCountUp(target: number, ms = 900) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      setValue(Math.round(target * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, ms]);
  return value;
}

/**
 * Thẻ xanh thép bên phải: bài được giao (học viên) hoặc phương tiện để trình diễn (giảng viên, quản lý).
 * Bấm một dòng → sân khấu chuyển sang bài đó. Dòng đang chiếu nổi trắng.
 */
export function AssignmentsPanel({
  count,
  label,
  items,
  activeKey,
  onSelect,
  emptyText,
}: {
  count: number;
  label: string;
  items: PanelItem[];
  activeKey: string | undefined;
  onSelect: (key: string) => void;
  emptyText: string;
}) {
  const shown = useCountUp(count);

  return (
    <section
      aria-label={label}
      className="flex min-h-0 flex-1 animate-[rise_.8s_var(--ease-out-expo)_.15s_both] flex-col gap-3.5 overflow-hidden rounded-[28px] bg-brand px-[22px] pt-[22px] pb-[18px] text-white"
    >
      <div className="flex items-baseline gap-2.5">
        <b className="text-[44px] leading-none font-extrabold tabular-nums">{shown}</b>
        <span className="text-sm font-semibold">{label}</span>
      </div>

      {items.length === 0 ? (
        <p className="rounded-[18px] bg-white/20 px-3.5 py-3 text-sm">{emptyText}</p>
      ) : (
        <ul className="-mx-1 flex min-h-0 flex-col gap-2 overflow-y-auto px-1 pb-1">
          {items.map((item, i) => {
            const on = item.key === activeKey;
            return (
              <li
                key={item.key}
                className="animate-[rise_.6s_var(--ease-out-expo)_both]"
                style={{ animationDelay: `${300 + i * 90}ms` }}
              >
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => onSelect(item.key)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2.5 rounded-[18px] px-3.5 py-3 text-left transition-[background,color,transform,box-shadow] duration-500 ease-out-expo active:scale-[0.98]',
                    on
                      ? 'bg-card text-card-foreground shadow-[0_10px_24px_rgb(40_60_80/0.18)]'
                      : 'bg-white/20 hover:translate-x-1 hover:bg-white/30',
                  )}
                >
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <b className="truncate text-sm font-bold">{item.title}</b>
                    <span className={cn('truncate text-xs', on ? 'text-muted-foreground' : 'opacity-90')}>
                      {item.meta}
                    </span>
                  </span>
                  <span
                    className={cn(
                      'flex h-[26px] shrink-0 items-center rounded-full px-2.5 text-[11px] font-semibold transition-colors duration-500',
                      on ? 'bg-primary text-primary-foreground' : 'bg-transparent',
                    )}
                  >
                    {item.badge}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
