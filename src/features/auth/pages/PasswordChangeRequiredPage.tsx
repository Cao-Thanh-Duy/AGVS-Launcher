import { LockKeyhole } from 'lucide-react';
import { Navigate } from 'react-router';

import { WindowFrame } from '@/components/layout/WindowFrame';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/shared/constants/routes';

import { PasswordChangeForm } from '../components/PasswordChangeForm';
import { useAuth } from '../hooks/authContext';

/**
 * Bắt buộc đổi mật khẩu lần đầu (BR-05, MSG-20): màn riêng ngoài khung chính, chỉ có đổi mật khẩu hoặc đăng xuất.
 * Đổi xong `mustChangePassword` tắt → chuyển về Trang chủ. Hồ sơ thường là trang `ProfilePage` trong khung chính.
 */
export function PasswordChangeRequiredPage() {
  const { session, logout, loggingOut } = useAuth();
  if (!session) return <Navigate to={ROUTES.login} replace />;
  if (!session.user.mustChangePassword) return <Navigate to={ROUTES.home} replace />;

  return (
    <WindowFrame className="overflow-y-auto px-6 py-6">
      <main className="m-auto w-full max-w-lg animate-[rise_.7s_var(--ease-out-expo)_both] rounded-[28px] bg-card p-8 shadow-float">
        <div className="flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-full bg-primary text-primary-foreground">
            <LockKeyhole aria-hidden="true" />
          </span>
          <h1 className="text-[28px] font-extrabold tracking-tight">Cần đổi mật khẩu</h1>
        </div>
        <p className="mt-3 mb-4 text-sm text-muted-foreground">
          Chào {session.user.fullName}. Hãy đặt mật khẩu mới trước khi tiếp tục. (MSG-20)
        </p>
        <PasswordChangeForm
          secondary={
            <Button type="button" variant="secondary" disabled={loggingOut} onClick={logout}>
              Đăng xuất
            </Button>
          }
        />
      </main>
    </WindowFrame>
  );
}
