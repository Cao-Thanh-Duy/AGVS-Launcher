import { Minus, Square, X } from 'lucide-react';
import type { ReactNode } from 'react';

import { env } from '@/shared/constants/env';
import { AgvsLogo } from '@/shared/icons/AgvsIcons';
import { appWindow, inTauri } from '@/shared/lib/tauri';
import { cn } from '@/shared/lib/utils';

/**
 * Thanh tiêu đề tự vẽ cho cửa sổ không viền (tauri.conf.json: decorations=false).
 * Cả dải là vùng kéo cửa sổ (data-tauri-drag-region); 3 nút bên phải không kéo.
 */
export function TitleBar({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <header
      data-tauri-drag-region
      className={cn(
        'absolute inset-x-0 top-0 z-30 flex h-18 items-center justify-between gap-3 px-5 sm:px-8',
        className,
      )}
    >
      <div className="pointer-events-none flex shrink-0 items-center gap-2.5">
        <span className="grid size-10 place-items-center rounded-full text-xl text-foreground launcher-glass">
          <AgvsLogo aria-hidden="true" />
        </span>
        <span className="text-sm font-semibold tracking-wider">AGVS</span>
        <span className="hidden border-l pl-2.5 text-xs text-muted-foreground sm:inline">Launcher</span>
      </div>
      <div className="flex min-w-0 items-center gap-3">
        {children ?? <span className="font-mono text-xs text-muted-foreground">v{env.appVersion}</span>}
        {inTauri && (
          <div className="flex shrink-0 rounded-full p-1 launcher-glass">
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
        )}
      </div>
    </header>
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
        'grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground [&_svg]:size-4',
        danger && 'hover:bg-destructive/15 hover:text-destructive',
      )}
    >
      {children}
    </button>
  );
}
