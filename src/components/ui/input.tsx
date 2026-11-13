import type { ComponentProps } from 'react';

import { cn } from '@/shared/lib/utils';

export function Input({ className, type, ...props }: ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-13 w-full min-w-0 rounded-full bg-input px-5 text-[0.9375rem] font-medium transition-[background,box-shadow] duration-300 outline-none placeholder:font-normal placeholder:text-muted-foreground/70',
        'hover:bg-muted focus-visible:bg-white focus-visible:shadow-[0_0_0_2px_var(--ring)]',
        'disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:shadow-[0_0_0_2px_var(--destructive)]',
        className,
      )}
      {...props}
    />
  );
}
