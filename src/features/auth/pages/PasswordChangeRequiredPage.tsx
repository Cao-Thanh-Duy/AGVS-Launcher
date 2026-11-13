import { ArrowLeft, LockKeyhole, UserRound } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';

import { toApiError } from '@/api/client';
import { WindowFrame } from '@/components/layout/WindowFrame';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ROUTES } from '@/shared/constants/routes';

import { useAuth } from '../hooks/authContext';
import { ROLE_LABEL } from '../types';

/** P-01: hồ sơ + đổi mật khẩu (kể cả bắt buộc lần đầu). Đổi mật khẩu qua command Rust (LCH-01). */
export function PasswordChangeRequiredPage() {
  const { session, changePassword, logout, loggingOut } = useAuth();
  const navigate = useNavigate();
  const id = useId();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  if (!session) return <Navigate to={ROUTES.login} replace />;
  const { user } = session;
  const required = user.mustChangePassword;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending || loggingOut) return;
    setSuccess(false);
    if (newPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận chưa khớp. (MSG-06)');
      return;
    }
    if (newPassword === currentPassword) {
      setError('Mật khẩu mới phải khác mật khẩu hiện tại. (MSG-24)');
      return;
    }
    if (newPassword.length < 8 || !/\p{L}/u.test(newPassword) || !/\p{Nd}/u.test(newPassword)) {
      setError('Mật khẩu mới cần ít nhất 8 ký tự, gồm chữ và số. (MSG-24)');
      return;
    }
    setError('');
    setPending(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess(true);
    } catch (failure) {
      const apiError = toApiError(failure);
      if (apiError?.code === 'AUTH_INVALID') {
        setCurrentPassword('');
        setError('Mật khẩu hiện tại không đúng. (MSG-01)');
      } else if (apiError?.code === 'AUTH_OFFLINE' || apiError?.code === 'AUTH_UNAVAILABLE') {
        setError('Không kết nối được máy chủ. (MSG-19)');
      } else {
        setError(apiError?.details[0]?.message ?? apiError?.message ?? 'Không thể đổi mật khẩu.');
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <WindowFrame className="overflow-y-auto px-6 py-6">
      <main className="m-auto w-full max-w-lg animate-[rise_.7s_var(--ease-out-expo)_both] rounded-[28px] bg-card p-8 shadow-float">
        <div className="flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-full bg-primary text-primary-foreground">
            {required ? <LockKeyhole aria-hidden="true" /> : <UserRound aria-hidden="true" />}
          </span>
          <h1 className="text-[28px] font-extrabold tracking-tight">
            {required ? 'Cần đổi mật khẩu' : 'Hồ sơ của bạn'}
          </h1>
        </div>
        {required ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Hãy đặt mật khẩu mới trước khi tiếp tục. (MSG-20)
          </p>
        ) : (
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-2xl bg-secondary px-4 py-3 text-sm">
            <dt className="text-muted-foreground">Họ tên</dt>
            <dd className="font-medium">{user.fullName}</dd>
            <dt className="text-muted-foreground">Tên đăng nhập</dt>
            <dd className="font-medium">{user.username}</dd>
            <dt className="text-muted-foreground">Email</dt>
            <dd className="font-medium break-all">{user.email ?? 'Chưa có'}</dd>
            <dt className="text-muted-foreground">Vai trò</dt>
            <dd className="font-medium">{ROLE_LABEL[user.role]}</dd>
          </dl>
        )}
        <form className="mt-4 grid gap-3" onSubmit={(event) => void submit(event)}>
          <div className="grid gap-1.5">
            <Label htmlFor={`${id}-current`}>Mật khẩu hiện tại</Label>
            <Input
              id={`${id}-current`}
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              disabled={pending || loggingOut}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`${id}-new`}>Mật khẩu mới</Label>
            <Input
              id={`${id}-new`}
              type="password"
              autoComplete="new-password"
              required
              value={newPassword}
              disabled={pending || loggingOut}
              onChange={(event) => setNewPassword(event.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`${id}-confirm`}>Nhập lại mật khẩu mới</Label>
            <Input
              id={`${id}-confirm`}
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              disabled={pending || loggingOut}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </div>
          {error && (
            <p
              role="alert"
              className="animate-in rounded-2xl bg-destructive-soft px-4 py-2.5 text-sm text-destructive fade-in-0 slide-in-from-top-1"
            >
              {error}
            </p>
          )}
          {success && (
            <p
              role="status"
              className="animate-in rounded-2xl bg-ok-soft px-4 py-2.5 text-sm text-ok fade-in-0 slide-in-from-top-1"
            >
              Đã đổi mật khẩu. (MSG-09)
            </p>
          )}
          <div className="mt-1 flex flex-wrap justify-between gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={pending || loggingOut}
              onClick={required ? logout : () => void navigate(ROUTES.home, { replace: true })}
            >
              {!required && <ArrowLeft />}
              {required ? 'Đăng xuất' : 'Về trang chủ'}
            </Button>
            <Button type="submit" disabled={pending || loggingOut}>
              {pending ? 'Đang đổi mật khẩu…' : 'Đổi mật khẩu'}
            </Button>
          </div>
        </form>
      </main>
    </WindowFrame>
  );
}
