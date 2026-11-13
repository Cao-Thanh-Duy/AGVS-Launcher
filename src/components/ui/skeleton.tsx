import type { ComponentProps } from 'react';

import { cn } from '@/shared/lib/utils';

/** Khối giữ chỗ khi đang tải. */
export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      className={cn('animate-pulse rounded-xl bg-black/[0.06]', className)}
      {...props}
    />
  );
}
