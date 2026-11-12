import type { ComponentProps } from 'react';

import { cn } from '@/shared/lib/utils';

export function Input({ className, type, ...props }: ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-12 w-full min-w-0 rounded-full border border-input bg-background/25 px-4 text-sm transition-[border,background,box-shadow] outline-none placeholder:text-muted-foreground/80',
        'focus-visible:border-ring/75 focus-visible:bg-background/45 focus-visible:ring-2 focus-visible:ring-ring/20',
        'disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive/70 aria-invalid:ring-destructive/20',
        className,
      )}
      {...props}
    />
  );
}
