import { Navigate, Outlet, useLocation, useNavigate } from 'react-router';

import { IconRail } from '@/components/layout/IconRail';
import { TitleBar } from '@/components/layout/TitleBar';
import { PasswordChangeNotice, useAuth } from '@/features/auth';
import { ROUTES } from '@/shared/constants/routes';

/** Khung sau đăng nhập: thanh icon trái + vùng nội dung. Chưa đăng nhập → về màn Login. */
export function AppShell() {
  const { session, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname, state } = useLocation();

  if (!session) return <Navigate to={ROUTES.login} replace />;
  if (session.user.mustChangePassword) return <Navigate to={ROUTES.profile} replace />;

  return (
    <div className="relative flex h-full overflow-hidden">
      <TitleBar />
      <IconRail
        onLogout={() => {
          logout();
          void navigate(ROUTES.login, { replace: true });
        }}
      />
      <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <Outlet />
        {pathname === ROUTES.home && state?.passwordChanged === true && (
          <div className="absolute right-6 bottom-6 z-20">
            <PasswordChangeNotice onDismiss={() => void navigate(ROUTES.home, { replace: true })} />
          </div>
        )}
      </main>
    </div>
  );
}
