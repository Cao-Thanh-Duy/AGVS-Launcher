import { Navigate, Outlet, useLocation, useNavigate } from 'react-router';

import { IconRail } from '@/components/layout/IconRail';
import { WindowFrame } from '@/components/layout/WindowFrame';
import { useAuth } from '@/features/auth';
import { ROUTES } from '@/shared/constants/routes';

/** Khung sau đăng nhập: thanh điều hướng trái + vùng nội dung. Chưa đăng nhập → về màn Login. */
export function AppShell() {
  const { session, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  if (!session) return <Navigate to={ROUTES.login} replace />;
  if (session.user.mustChangePassword) return <Navigate to={ROUTES.profile} replace />;

  return (
    <WindowFrame>
      <IconRail
        onLogout={() => {
          logout();
          void navigate(ROUTES.login, { replace: true });
        }}
      />
      {/* key theo đường dẫn: đổi mục trên thanh điều hướng thì nội dung trượt lên + hiện dần */}
      <main
        key={pathname}
        className="relative flex min-w-0 flex-1 animate-in flex-col overflow-hidden duration-500 ease-out-expo fade-in-0 slide-in-from-bottom-3"
      >
        <Outlet />
      </main>
    </WindowFrame>
  );
}
