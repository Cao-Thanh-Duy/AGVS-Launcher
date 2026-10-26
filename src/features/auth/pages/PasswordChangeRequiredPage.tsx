import { ArrowLeft, LockKeyhole, UserRound } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router';

import { TitleBar } from '@/components/layout/TitleBar';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/shared/constants/routes';

import { useAuth } from '../hooks/authContext';
import type { LauncherRole } from '../types';

const ROLE_LABEL: Record<LauncherRole, string> = {
  Trainee: 'Học viên',
  Instructor: 'Giảng viên',
  'Training Manager': 'Quản lý đào tạo',
};

/** P-01 có điểm vào từ Home; biểu mẫu hồ sơ và đổi mật khẩu hoàn chỉnh thuộc L-UI-03. */
export function PasswordChangeRequiredPage() {
  const { session, logout } = useAuth();
  const navigate = useNavigate();

  if (!session) return <Navigate to={ROUTES.login} replace />;
  const required = session.user.mustChangePassword;

  return (
    <div className="relative flex h-full items-center justify-center px-6 pt-10">
      <TitleBar />
      <main className="w-full max-w-lg rounded-3xl border border-border bg-card p-8 shadow-2xl">
        <span className="mb-6 grid size-12 place-items-center rounded-2xl bg-brand/15 text-brand">
          {required ? <LockKeyhole aria-hidden="true" /> : <UserRound aria-hidden="true" />}
        </span>
        <p className="mb-2 text-xs font-semibold tracking-[0.2em] text-brand uppercase">P-01 · Hồ sơ</p>
        <h1 className="text-3xl font-semibold">{required ? 'Cần đổi mật khẩu' : 'Hồ sơ của bạn'}</h1>
        {!required && (
          <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 rounded-2xl border border-border bg-secondary/40 p-4 text-sm">
            <dt className="text-muted-foreground">Họ tên</dt>
            <dd className="font-medium">{session.user.fullName}</dd>
            <dt className="text-muted-foreground">Tên đăng nhập</dt>
            <dd className="font-medium">{session.user.username}</dd>
            <dt className="text-muted-foreground">Vai trò</dt>
            <dd className="font-medium">{ROLE_LABEL[session.user.role]}</dd>
          </dl>
        )}
        <p className="mt-4 text-sm leading-6 text-muted-foreground">
          {required
            ? 'Tài khoản này cần đổi mật khẩu tạm trước khi vào mô phỏng. Hiện chưa thể đổi mật khẩu tại Launcher; vui lòng liên hệ giảng viên hoặc quản trị viên để được hỗ trợ.'
            : 'Chức năng đổi mật khẩu sẽ có trong bản hoàn thiện. Nếu cần hỗ trợ tài khoản, hãy liên hệ giảng viên hoặc quản trị viên.'}
        </p>
        <Button
          type="button"
          variant="secondary"
          className="mt-8"
          onClick={() => {
            if (required) {
              logout();
              void navigate(ROUTES.login, { replace: true });
            } else {
              void navigate(ROUTES.home);
            }
          }}
        >
          {!required && <ArrowLeft />}
          {required ? 'Đăng xuất' : 'Về trang chủ'}
        </Button>
      </main>
    </div>
  );
}
