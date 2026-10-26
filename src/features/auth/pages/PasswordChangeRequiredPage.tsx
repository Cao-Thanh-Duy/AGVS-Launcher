import { LockKeyhole } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router';

import { TitleBar } from '@/components/layout/TitleBar';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/shared/constants/routes';

import { useAuth } from '../hooks/authContext';

/** Điểm vào P-01 khi mật khẩu tạm cần đổi; biểu mẫu P-01 thuộc task L-UI-03. */
export function PasswordChangeRequiredPage() {
  const { session, logout } = useAuth();
  const navigate = useNavigate();

  if (!session) return <Navigate to={ROUTES.login} replace />;
  if (!session.user.mustChangePassword) return <Navigate to={ROUTES.home} replace />;

  return (
    <div className="relative flex h-full items-center justify-center px-6 pt-10">
      <TitleBar />
      <main className="w-full max-w-lg rounded-3xl border border-border bg-card p-8 shadow-2xl">
        <span className="mb-6 grid size-12 place-items-center rounded-2xl bg-brand/15 text-brand">
          <LockKeyhole aria-hidden="true" />
        </span>
        <p className="mb-2 text-xs font-semibold tracking-[0.2em] text-brand uppercase">P-01 · Hồ sơ</p>
        <h1 className="text-3xl font-semibold">Cần đổi mật khẩu</h1>
        <p className="mt-4 text-sm leading-6 text-muted-foreground">
          Tài khoản này cần đổi mật khẩu tạm trước khi vào mô phỏng. Hiện chưa thể đổi mật khẩu tại Launcher;
          vui lòng liên hệ giảng viên hoặc quản trị viên để được hỗ trợ.
        </p>
        <Button
          type="button"
          variant="secondary"
          className="mt-8"
          onClick={() => {
            logout();
            void navigate(ROUTES.login, { replace: true });
          }}
        >
          Đăng xuất
        </Button>
      </main>
    </div>
  );
}
