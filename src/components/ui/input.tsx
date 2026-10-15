import type { ComponentProps } from 'react';

import { cn } from '@/shared/lib/utils';

export function Input({ className, type, ...props }: ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-12 w-full min-w-0 rounded-xl border border-input bg-white/[0.03] px-4 text-[0.9375rem] transition-[border,background,box-shadow] outline-none placeholder:text-muted-foreground/70',
        'focus-visible:border-brand/60 focus-visible:bg-white/[0.05] focus-visible:ring-[3px] focus-visible:ring-brand/20',
        'disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive/70 aria-invalid:ring-destructive/20',
        className,
      )}
      {...props}
    />
  );
}
