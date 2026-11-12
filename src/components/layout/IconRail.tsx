import type { ComponentType, SVGProps } from 'react';
import { NavLink, useMatch } from 'react-router';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ROUTES } from '@/shared/constants/routes';
import {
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

/** Thanh điều hướng dọc trên desktop, chuyển xuống đáy khi cửa sổ hẹp. */
export function IconRail({ onLogout, loggingOut }: { onLogout: () => void; loggingOut: boolean }) {
  return (
    <nav
      aria-label="Điều hướng chính"
      className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full p-1.5 launcher-glass lg:top-1/2 lg:right-auto lg:bottom-auto lg:left-6 lg:translate-x-0 lg:-translate-y-1/2 lg:flex-col"
    >
      <ul className="flex items-center gap-1 lg:flex-col">
        {MAIN_NAV.map((item) => (
          <li key={item.to}>
            <RailLink {...item} />
          </li>
        ))}
      </ul>

      <div className="flex items-center gap-1 border-l pl-1 lg:flex-col lg:border-t lg:border-l-0 lg:pt-1 lg:pl-0">
        <RailLink to={ROUTES.settings} label="Cài đặt" icon={SettingsIcon} />
        <RailButton label="Đăng xuất" icon={LogoutIcon} onClick={onLogout} disabled={loggingOut} />
      </div>
    </nav>
  );
}

const itemClass =
  'relative grid size-10 place-items-center rounded-full text-lg text-muted-foreground transition-[background,color,transform] duration-200 hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:scale-95 sm:size-11';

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
              'bg-primary text-primary-foreground hover:bg-foreground hover:text-primary-foreground',
          )}
        >
          <Icon />
        </NavLink>
      </TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  );
}

function RailButton({
  label,
  icon: Icon,
  onClick,
  disabled,
}: {
  label: string;
  icon: Icon;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" aria-label={label} onClick={onClick} className={itemClass} disabled={disabled}>
          <Icon />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  );
}
