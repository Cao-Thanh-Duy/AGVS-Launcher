import type { ComponentProps } from 'react';

import { cn } from '@/shared/lib/utils';

/** Thẻ panel sáng bo lớn. Dùng CardHeader/CardTitle/CardContent/CardFooter để giữ khoảng cách thống nhất. */
export function Card({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card"
      className={cn(
        'flex h-full flex-col gap-4 rounded-[28px] bg-card p-5 text-card-foreground shadow-float',
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-header"
      className={cn('flex items-center justify-between gap-2', className)}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: ComponentProps<'h3'>) {
  return (
    <h3
      data-slot="card-title"
      className={cn('text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase', className)}
      {...props}
    />
  );
}

export function CardContent({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-content" className={cn('flex-1', className)} {...props} />;
}

export function CardFooter({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-footer" className={cn('flex items-center', className)} {...props} />;
}
