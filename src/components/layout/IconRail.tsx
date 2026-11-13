import { CircleHelp, House, LogOut, Moon, Settings, Sun, UserRound, type LucideIcon } from 'lucide-react';
import { NavLink, useLocation } from 'react-router';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { MEDIA } from '@/shared/constants/media';
import { ROUTES } from '@/shared/constants/routes';
import { useTheme } from '@/shared/hooks/useTheme';
import { cn } from '@/shared/lib/utils';

// Bài được giao / Kết quả / Thư viện xe thuộc Unity (01 §1) nên không có trên thanh này.
const NAV: { to: string; label: string; icon: LucideIcon }[] = [
  { to: ROUTES.home, label: 'Trang chủ', icon: House },
  { to: ROUTES.profile, label: 'Hồ sơ', icon: UserRound },
  { to: ROUTES.help, label: 'Hướng dẫn', icon: CircleHelp },
  { to: ROUTES.settings, label: 'Cài đặt', icon: Settings },
];

const ITEM = 44; // cỡ nút tròn
const GAP = 6; // khoảng cách giữa các nút — chỉ báo trượt tính theo (ITEM + GAP)

/** Thanh điều hướng dọc: logo tròn đen + viên sáng chứa nút; chấm đen trượt tới mục đang chọn. */
export function IconRail({ onLogout }: { onLogout: () => void }) {
  const { pathname } = useLocation();
  const active = NAV.findIndex((item) => pathname.startsWith(item.to));

  return (
    <nav aria-label="Điều hướng chính" className="flex w-24 shrink-0 flex-col items-center gap-5 py-5">
      <div className="grid size-14 animate-in place-items-center overflow-hidden rounded-full bg-logo shadow-cta duration-700 ease-spring zoom-in-50">
        <img src={MEDIA.brand.iconWhite} alt="AGVS" className="size-10 object-contain" />
      </div>

      <div className="flex w-[60px] flex-1 animate-in flex-col items-center rounded-full bg-rail py-2 shadow-float delay-100 duration-700 ease-out-expo fade-in-0 fill-mode-both slide-in-from-left-6">
        <ul className="relative flex flex-col items-center" style={{ gap: GAP }}>
          {active >= 0 && (
            <li
              aria-hidden="true"
              className="absolute top-0 left-0 size-11 rounded-full bg-primary shadow-cta transition-transform duration-500 ease-spring"
              style={{ transform: `translateY(${active * (ITEM + GAP)}px)` }}
            />
          )}
          {NAV.map((item) => (
            <li key={item.to} className="relative">
              <RailLink {...item} isActive={NAV[active]?.to === item.to} />
            </li>
          ))}
        </ul>

        <div className="mt-auto flex flex-col items-center gap-1.5">
          <ThemeButton />
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" aria-label="Đăng xuất" onClick={onLogout} className={itemClass}>
                <LogOut />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">Đăng xuất</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </nav>
  );
}

/** Nút sáng/tối: mặt trời và mặt trăng xoay chéo nhau khi đổi; chế độ mới lan ra từ chính nút này. */
function ThemeButton() {
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';
  const label = dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối';
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          aria-pressed={dark}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            toggle({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
          }}
          className={cn(itemClass, 'overflow-hidden')}
        >
          <Sun
            className={cn(
              'absolute transition-[transform,opacity] duration-500 ease-spring',
              dark ? 'translate-y-6 rotate-90 opacity-0' : 'translate-y-0 rotate-0 opacity-100',
            )}
          />
          <Moon
            className={cn(
              'absolute transition-[transform,opacity] duration-500 ease-spring',
              dark ? 'translate-y-0 rotate-0 opacity-100' : '-translate-y-6 -rotate-90 opacity-0',
            )}
          />
        </button>
      </TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

const itemClass =
  'relative grid size-11 place-items-center rounded-full text-foreground/80 transition-[color,background,transform] duration-300 hover:bg-foreground/[0.07] hover:text-foreground active:scale-90 [&_svg]:size-[18px] [&_svg]:stroke-[1.8]';

function RailLink({
  to,
  label,
  icon: Icon,
  isActive,
}: {
  to: string;
  label: string;
  icon: LucideIcon;
  isActive: boolean;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {/* className phải là chuỗi: TooltipTrigger asChild gộp className, không hiểu dạng hàm của NavLink */}
        <NavLink
          to={to}
          aria-label={label}
          aria-current={isActive ? 'page' : undefined}
          className={cn(
            itemClass,
            isActive && 'text-primary-foreground hover:bg-transparent hover:text-primary-foreground',
          )}
        >
          <Icon />
        </NavLink>
      </TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}
