import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

import { cn } from '@/shared/lib/utils';

import type { StageCondition } from '../types';

export interface StageSlide {
  key: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  chips: string[];
  image: string;
  imageAlt: string;
  /** Cỡ ảnh: wide = đoàn xe + tàu bay (chiếm hết bề ngang), vehicle = một xe nhìn ngang, tall = xe cao. */
  fit: 'wide' | 'vehicle' | 'tall';
}

const SLIDE_MS = 8000;
const FIT: Record<StageSlide['fit'], string> = {
  wide: 'max-h-full',
  vehicle: 'max-h-[70%] max-w-[76%]',
  tall: 'max-h-[86%]',
};
const EXIT_MS = 900;
const LAYERS: StageCondition[] = ['day', 'night', 'rain', 'fog'];

/**
 * Sân khấu lớn của Home: các slide (bài được giao / phương tiện) tự chuyển; xe lăn vào từ phải, xe cũ lăn ra
 * bên trái. Nền + chữ đổi theo điều kiện (ngày, đêm, mưa, sương mù). Rê chuột vào sân khấu thì dừng tự chuyển.
 */
export function HeroStage({
  slides,
  active,
  onActiveChange,
  condition,
  footer,
}: {
  slides: StageSlide[];
  active: number;
  onActiveChange: (index: number) => void;
  condition: StageCondition;
  footer: ReactNode;
}) {
  const [paused, setPaused] = useState(false);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [shown, setShown] = useState(active);

  // Giữ lại slide cũ một nhịp để chạy hiệu ứng rời sân khấu
  if (shown !== active) {
    setLeaving(shown);
    setShown(active);
  }
  useEffect(() => {
    if (leaving === null) return;
    const timer = window.setTimeout(() => setLeaving(null), EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  const slide = slides[active] ?? slides[0];
  const old = leaving === null ? undefined : slides[leaving];
  if (!slide) return null;

  const go = (step: number) => onActiveChange((active + step + slides.length) % slides.length);

  return (
    <section
      aria-label="Bài tiếp theo"
      aria-roledescription="carousel"
      data-cond={condition}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative isolate flex min-w-0 flex-1 flex-col overflow-hidden rounded-[28px] px-7 pt-[26px] pb-6 text-stage-fg transition-colors duration-1000"
    >
      {/* Nền theo điều kiện */}
      {LAYERS.map((c) => (
        <div
          key={c}
          aria-hidden="true"
          className={cn(
            `stage-${c} absolute inset-0 -z-20 transition-opacity duration-1000 ease-in-out`,
            condition === c ? 'opacity-100' : 'opacity-0',
          )}
        />
      ))}
      <div
        aria-hidden="true"
        className={cn(
          'absolute inset-x-0 bottom-[34%] -z-10 h-3 transition-opacity duration-1000',
          condition === 'night' ? 'opacity-100' : 'opacity-0',
        )}
      >
        <div className="apron-lights size-full animate-[twinkle_2.4s_ease-in-out_infinite]" />
      </div>

      {/* Chữ */}
      <div className="flex items-start justify-between gap-4">
        <div key={slide.key} className="flex min-w-0 flex-col gap-2.5">
          <span className="flex h-7 animate-[rise_.6s_var(--ease-out-expo)_both] items-center gap-2 self-start rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground">
            <span className="size-1.5 rounded-full bg-primary-foreground" />
            {slide.eyebrow}
          </span>
          <h2 className="animate-[rise_.7s_var(--ease-out-expo)_.08s_both] truncate text-[46px] leading-[1.05] font-extrabold tracking-[-0.03em]">
            {slide.title}
          </h2>
          <p className="animate-[rise_.7s_var(--ease-out-expo)_.16s_both] text-sm text-stage-sub transition-colors duration-1000">
            {slide.subtitle}
          </p>
        </div>
        <div key={`${slide.key}-chips`} className="flex max-w-[260px] flex-wrap justify-end gap-1.5">
          {slide.chips.map((chip, i) => (
            <span
              key={chip}
              className="flex h-[30px] animate-[rise_.6s_var(--ease-spring)_both] items-center rounded-full bg-stage-chip px-3 text-xs font-semibold whitespace-nowrap text-stage-chip-fg backdrop-blur-sm transition-colors duration-1000"
              style={{ animationDelay: `${200 + i * 80}ms` }}
            >
              {chip}
            </span>
          ))}
        </div>
      </div>

      {/* Phương tiện */}
      <div className="relative min-h-0 flex-1">
        {old && (
          <StageImage
            key={`out-${old.key}`}
            slide={old}
            className="animate-[stage-out_.9s_var(--ease-out-expo)_both]"
          />
        )}
        <StageImage
          key={`in-${slide.key}`}
          slide={slide}
          className="animate-[stage-in_1.1s_var(--ease-out-expo)_both]"
        />

        {/* Mưa / sương phủ TRƯỚC xe */}
        <div
          aria-hidden="true"
          className={cn(
            'rain-layer pointer-events-none absolute -inset-x-7 -top-40 bottom-0 transition-opacity duration-1000',
            condition === 'rain' ? 'opacity-70' : 'opacity-0',
          )}
        />
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute -inset-x-7 inset-y-0 overflow-hidden transition-opacity duration-1000',
            condition === 'fog' ? 'opacity-100' : 'opacity-0',
          )}
        >
          <div className="absolute inset-y-[10%] -left-1/4 w-[150%] animate-[fog-drift_10s_ease-in-out_infinite_alternate] bg-[radial-gradient(ellipse_at_center,rgb(255_255_255/0.8),transparent_62%)]" />
          <div className="absolute inset-y-[30%] -left-1/4 w-[150%] animate-[fog-drift_14s_ease-in-out_-5s_infinite_alternate-reverse] bg-[radial-gradient(ellipse_at_center,rgb(255_255_255/0.6),transparent_60%)]" />
        </div>

        {slides.length > 1 && (
          <div className="absolute top-3 right-0 flex items-center gap-2">
            <StageArrow label="Bài trước" onClick={() => go(-1)}>
              <ChevronLeft />
            </StageArrow>
            <div className="flex gap-1.5" role="tablist" aria-label="Chọn bài">
              {slides.map((s, i) => (
                <button
                  key={s.key}
                  type="button"
                  role="tab"
                  aria-selected={i === active}
                  aria-label={s.title}
                  onClick={() => onActiveChange(i)}
                  className={cn(
                    'relative h-1.5 overflow-hidden rounded-full bg-current/20 transition-[width] duration-500 ease-out-expo',
                    i === active ? 'w-10' : 'w-4 hover:bg-current/35',
                  )}
                >
                  {i === active && (
                    <span
                      key={`${s.key}-${active}`}
                      className="absolute inset-0 origin-left animate-[progress-fill_linear_both] rounded-full bg-current"
                      style={{
                        animationDuration: `${SLIDE_MS}ms`,
                        animationPlayState: paused ? 'paused' : 'running',
                      }}
                      onAnimationEnd={() => go(1)}
                    />
                  )}
                </button>
              ))}
            </div>
            <StageArrow label="Bài sau" onClick={() => go(1)}>
              <ChevronRight />
            </StageArrow>
          </div>
        )}
      </div>

      {footer}
    </section>
  );
}

function StageImage({ slide, className }: { slide: StageSlide; className?: string }) {
  return (
    <div className={cn('absolute inset-x-0 top-10 bottom-4 flex items-end justify-center', className)}>
      <div className="relative flex h-full w-full animate-[float_6s_ease-in-out_infinite] items-end justify-center">
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-[12%] h-6 w-[76%] animate-[shadow-breathe_6s_ease-in-out_infinite] rounded-[50%] bg-[radial-gradient(closest-side,rgb(0_0_0/0.28),transparent)]"
        />
        <img
          src={slide.image}
          alt={slide.imageAlt}
          draggable={false}
          className={cn(
            'relative max-w-full object-contain drop-shadow-[0_24px_20px_rgb(0_0_0/0.16)]',
            FIT[slide.fit],
          )}
        />
      </div>
    </div>
  );
}

function StageArrow({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-8 place-items-center rounded-full bg-stage-chip text-stage-chip-fg backdrop-blur-sm transition-[transform,background] duration-300 hover:scale-110 active:scale-90 [&_svg]:size-4"
    >
      {children}
    </button>
  );
}
