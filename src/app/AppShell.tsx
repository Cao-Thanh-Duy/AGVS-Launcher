import { ChevronDown } from 'lucide-react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router';

import { IconRail } from '@/components/layout/IconRail';
import { TitleBar } from '@/components/layout/TitleBar';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { PasswordChangeNotice, ProfileDialog, ROLE_LABEL, useAuth } from '@/features/auth';
import { ApronBackdrop } from '@/shared/components/ApronBackdrop';
import { ROUTES } from '@/shared/constants/routes';

/** Khung sau đăng nhập, giữ điểm mở hồ sơ và điều hướng khi chuyển trang. */
export function AppShell() {
  const { session, logout, loggingOut } = useAuth();
  const navigate = useNavigate();
  const { pathname, state } = useLocation();

  if (!session) return <Navigate to={ROUTES.login} replace />;
  if (session.user.mustChangePassword) return <Navigate to={ROUTES.profile} replace />;

  const { fullName, role } = session.user;
  const initials = fullName
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return (
    <div className="relative isolate flex h-full overflow-hidden">
      <ApronBackdrop />
      <TitleBar>
        <ProfileDialog
          trigger={
            <Button
              type="button"
              variant="glass"
              className="min-w-0 gap-2 pr-3 pl-1.5"
              aria-label="Hồ sơ"
              title="Hồ sơ"
            >
              <Avatar className="size-8">
                <AvatarFallback className="bg-brand text-xs text-primary-foreground">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="min-w-0 text-left leading-tight">
                <span className="block truncate text-xs font-medium">{fullName}</span>
                <span className="block truncate text-xs font-normal text-muted-foreground">
                  {ROLE_LABEL[role]}
                </span>
              </span>
              <ChevronDown className="ml-1 size-3.5 text-muted-foreground" aria-hidden="true" />
            </Button>
          }
        />
      </TitleBar>
      <IconRail onLogout={logout} loggingOut={loggingOut} />
      <main className="relative min-w-0 flex-1 overflow-hidden pt-18 pb-18 lg:pb-0 lg:pl-24">
        <Outlet />
        {pathname === ROUTES.home && state?.passwordChanged === true && (
          <div className="absolute inset-x-4 bottom-20 z-20 sm:inset-x-auto sm:right-6 lg:bottom-6">
            <PasswordChangeNotice onDismiss={() => void navigate(ROUTES.home, { replace: true })} />
          </div>
        )}
      </main>
    </div>
  );
}
