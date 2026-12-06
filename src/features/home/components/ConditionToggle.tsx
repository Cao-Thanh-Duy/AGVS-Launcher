import { CloudFog, CloudRain, Moon, Sun, type LucideIcon } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';

import { cn } from '@/shared/lib/utils';

import type { StageCondition } from '../types';

const OPTIONS: { id: StageCondition; label: string; icon: LucideIcon }[] = [
  { id: 'day', label: 'Ngày', icon: Sun },
  { id: 'night', label: 'Đêm', icon: Moon },
  { id: 'rain', label: 'Mưa', icon: CloudRain },
  { id: 'fog', label: 'Sương mù', icon: CloudFog },
];

/**
 * Nhóm chọn điều kiện xem trước (radiogroup). Viên đen trượt tới lựa chọn — vị trí đo từ nút thật nên đúng với
 * mọi độ dài chữ. Mũi tên trái/phải đổi lựa chọn như radio chuẩn.
 */
export function ConditionToggle({
  value,
  onChange,
}: {
  value: StageCondition;
  onChange: (value: StageCondition) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const [pill, setPill] = useState({ left: 0, width: 0 });
  const index = OPTIONS.findIndex((o) => o.id === value);

  useLayoutEffect(() => {
    const measure = () => {
      const el = refs.current[index];
      if (el) setPill({ left: el.offsetLeft, width: el.offsetWidth });
    };
    measure();
    // Font tải xong làm đổi bề rộng chữ → đo lại
    void document.fonts.ready.then(measure);
  }, [index]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = (index + (e.key === 'ArrowRight' ? 1 : -1) + OPTIONS.length) % OPTIONS.length;
    const option = OPTIONS[next];
    if (!option) return;
    onChange(option.id);
    refs.current[next]?.focus();
  };

  return (
    <div className="flex flex-col gap-2">
      <span
        id="cond-label"
        className="pl-1 text-xs font-semibold text-stage-sub transition-colors duration-1000"
      >
        Xem trước điều kiện
      </span>
      <div
        role="radiogroup"
        aria-labelledby="cond-label"
        onKeyDown={onKeyDown}
        className="relative flex h-12 items-center gap-1 rounded-full bg-stage-chip/70 p-1 backdrop-blur-sm transition-colors duration-1000"
      >
        <span
          aria-hidden="true"
          className="absolute top-1 h-10 rounded-full bg-primary shadow-cta transition-[left,width] duration-500 ease-spring"
          style={{ left: pill.left, width: pill.width }}
        />
        {OPTIONS.map((o, i) => {
          const on = o.id === value;
          const Icon = o.icon;
          return (
            <button
              key={o.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={o.label}
              tabIndex={on ? 0 : -1}
              onClick={() => onChange(o.id)}
              className={cn(
                'relative flex h-10 items-center gap-2 rounded-full px-4 text-[13px] font-semibold transition-colors duration-300 outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                on ? 'text-primary-foreground' : 'text-stage-fg/75 hover:text-stage-fg',
              )}
            >
              <Icon
                className={cn(
                  'size-4 transition-transform duration-500 ease-spring',
                  on && 'rotate-[360deg]',
                )}
              />
              {/* Cửa sổ hẹp (< 1280px): chỉ hiện chữ của lựa chọn đang bật để chân sân khấu không xuống dòng */}
              <span className={on ? undefined : 'hidden xl:inline'}>{o.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
