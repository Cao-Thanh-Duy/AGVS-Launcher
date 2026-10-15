import { Minus, Square, X } from 'lucide-react';

import { appWindow } from '@/shared/lib/tauri';
import { cn } from '@/shared/lib/utils';

/**
 * Thanh tiêu đề tự vẽ cho cửa sổ không viền (tauri.conf.json: decorations=false).
 * Cả dải là vùng kéo cửa sổ (data-tauri-drag-region); 3 nút bên phải không kéo.
 */
export function TitleBar({ className }: { className?: string }) {
  return (
    <div
      data-tauri-drag-region
      className={cn('absolute inset-x-0 top-0 z-50 flex h-10 items-center justify-end', className)}
    >
      <div className="flex h-full">
        <WindowButton label="Thu nhỏ" onClick={appWindow.minimize}>
          <Minus />
        </WindowButton>
        <WindowButton label="Phóng to" onClick={appWindow.toggleMaximize}>
          <Square className="size-3.5" />
        </WindowButton>
        <WindowButton label="Đóng" onClick={appWindow.close} danger>
          <X />
        </WindowButton>
      </div>
    </div>
  );
}

function WindowButton({
  label,
  onClick,
  danger,
  children,
}: {
  label: string;
  onClick: () => Promise<void>;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => void onClick()}
      className={cn(
        'grid h-full w-12 place-items-center text-foreground/60 transition-colors hover:bg-white/10 hover:text-foreground [&_svg]:size-4',
        danger && 'hover:bg-destructive hover:text-white',
      )}
    >
      {children}
    </button>
  );
}
