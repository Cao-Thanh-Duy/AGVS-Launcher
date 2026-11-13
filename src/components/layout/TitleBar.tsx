import { Minus, Square, X } from 'lucide-react';

import { MEDIA } from '@/shared/constants/media';
import { appWindow } from '@/shared/lib/tauri';
import { cn } from '@/shared/lib/utils';

/**
 * Thanh tiêu đề tự vẽ cho cửa sổ không viền (tauri.conf.json: decorations=false).
 * Cả dải là vùng kéo cửa sổ (data-tauri-drag-region); 3 nút bên phải không kéo.
 * Nằm trong luồng bố cục (cao 34px) phía trên khung bo góc — dùng qua WindowFrame.
 */
export function TitleBar({ className }: { className?: string }) {
  return (
    <div
      data-tauri-drag-region
      className={cn(
        'flex h-[34px] shrink-0 items-center justify-between pr-2 pl-4 text-xs font-medium text-muted-foreground',
        className,
      )}
    >
      <span data-tauri-drag-region className="pointer-events-none flex items-center gap-2">
        {/* Logo AGVS trắng trên ô tròn tối — nhìn rõ ở cả chế độ sáng và tối */}
        <span className="grid size-5 place-items-center rounded-md bg-logo">
          <img src={MEDIA.brand.iconWhite} alt="" className="size-3.5 object-contain" />
        </span>
        AGVS Launcher
      </span>
      <div className="flex gap-0.5">
        <WindowButton label="Thu nhỏ" onClick={appWindow.minimize}>
          <Minus />
        </WindowButton>
        <WindowButton label="Phóng to" onClick={appWindow.toggleMaximize}>
          <Square className="size-[11px]" />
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
        'grid h-[26px] w-9 place-items-center rounded-md text-muted-foreground transition-colors duration-200 hover:bg-foreground/[0.07] hover:text-foreground [&_svg]:size-3',
        danger && 'hover:bg-destructive hover:text-white',
      )}
    >
      {children}
    </button>
  );
}
