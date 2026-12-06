import { cn } from '@/shared/lib/utils';

type Tone = 'ok' | 'warn' | 'error' | 'neutral';

const TONE: Record<Tone, string> = {
  ok: 'bg-ok-soft text-ok',
  warn: 'bg-warn-soft text-warn',
  error: 'bg-destructive-soft text-destructive',
  neutral: 'bg-muted text-foreground',
};

/** Viên trạng thái có chấm màu; chấm "tỏa sóng" khi pulse (vd. máy chủ trực tuyến). Luôn kèm chữ. */
export function StatusPill({
  tone,
  children,
  pulse = false,
  className,
}: {
  tone: Tone;
  children: React.ReactNode;
  pulse?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-bold whitespace-nowrap transition-colors duration-500',
        TONE[tone],
        className,
      )}
    >
      <span className="relative inline-flex size-1.5">
        {pulse && (
          <span className="absolute inset-0 animate-[ping-soft_1.8s_ease-out_infinite] rounded-full bg-current" />
        )}
        <span className="relative size-1.5 rounded-full bg-current" />
      </span>
      {children}
    </span>
  );
}
