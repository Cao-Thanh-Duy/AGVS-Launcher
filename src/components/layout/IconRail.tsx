import type { ComponentType, SVGProps } from 'react';
import { NavLink, useMatch } from 'react-router';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ROUTES } from '@/shared/constants/routes';
import {
  AgvsLogo,
  AssignmentIcon,
  LogoutIcon,
  ScoreIcon,
  SettingsIcon,
  TowerIcon,
  Vehicle360Icon,
} from '@/shared/icons/AgvsIcons';
import { cn } from '@/shared/lib/utils';

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

const MAIN_NAV: { to: string; label: string; icon: Icon }[] = [
  { to: ROUTES.home, label: 'Trang chủ', icon: TowerIcon },
  { to: ROUTES.assignments, label: 'Bài được giao', icon: AssignmentIcon },
  { to: ROUTES.results, label: 'Kết quả', icon: ScoreIcon },
  { to: ROUTES.vehicles, label: 'Thư viện xe 360°', icon: Vehicle360Icon },
];

/** Thanh icon dọc bên trái: logo, nhóm điều hướng chính trong viên kính, cài đặt + đăng xuất ở đáy. */
export function IconRail({ onLogout }: { onLogout: () => void }) {
  return (
    <nav
      aria-label="Điều hướng chính"
      className="relative z-10 flex w-[84px] shrink-0 flex-col items-center gap-6 bg-rail/90 py-5"
    >
      <div className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-white/10 to-white/[0.02] text-2xl text-brand shadow-[inset_0_1px_0_rgb(255_255_255/0.12)]">
        <AgvsLogo />
      </div>

      <ul className="mt-8 flex flex-col items-center gap-2 rounded-full border border-white/[0.06] bg-white/[0.03] p-1.5">
        {MAIN_NAV.map((item) => (
          <li key={item.to}>
            <RailLink {...item} />
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-col items-center gap-2">
        <RailLink to={ROUTES.settings} label="Cài đặt" icon={SettingsIcon} />
        <RailButton label="Đăng xuất" icon={LogoutIcon} onClick={onLogout} />
      </div>
    </nav>
  );
}

const itemClass =
  'relative grid size-12 place-items-center rounded-full text-[1.375rem] text-foreground/55 transition-[background,color,transform] duration-200 hover:bg-white/[0.06] hover:text-foreground active:scale-95';

function RailLink({ to, label, icon: Icon }: { to: string; label: string; icon: Icon }) {
  const isActive = useMatch({ path: to, end: false }) !== null;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {/* className phải là chuỗi: TooltipTrigger asChild gộp className, không hiểu dạng hàm của NavLink */}
        <NavLink
          to={to}
          aria-label={label}
          className={cn(
            itemClass,
            isActive &&
              'bg-white text-background shadow-[0_8px_24px_-8px_rgb(255_255_255/0.45)] hover:bg-white hover:text-background',
          )}
        >
          <Icon />
        </NavLink>
      </TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

function RailButton({ label, icon: Icon, onClick }: { label: string; icon: Icon; onClick: () => void }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" aria-label={label} onClick={onClick} className={itemClass}>
          <Icon />
        </button>
      </TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}
