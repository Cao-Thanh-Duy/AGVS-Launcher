import type { ReactNode } from 'react';

import { cn } from '@/shared/lib/utils';

import { TitleBar } from './TitleBar';

/**
 * Bố cục gốc của mọi màn: thanh tiêu đề 34px + khung xám bo góc chiếm phần còn lại.
 * Khung hiện dần + phóng nhẹ khi vào màn để chuyển cảnh Login ↔ Home mềm.
 */
export function WindowFrame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="flex h-full flex-col bg-background">
      <TitleBar />
      <div
        className={cn(
          'relative mx-3.5 mb-3.5 flex min-h-0 flex-1 animate-in overflow-hidden rounded-xl bg-frame duration-500 ease-out-expo fade-in-0 zoom-in-98',
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}
