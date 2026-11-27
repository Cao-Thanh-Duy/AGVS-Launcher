import { useId, useState, type FormEvent, type ReactNode } from 'react';

import { toApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { useAuth } from '../hooks/authContext';

/**
 * Form đổi mật khẩu (P-01) dùng chung cho trang Hồ sơ và màn bắt buộc đổi mật khẩu lần đầu.
 * Kiểm BR-05 như Backend (≥ 8 ký tự, có chữ và số); đổi mật khẩu qua command Rust (LCH-01).
 */
export function PasswordChangeForm({ secondary }: { secondary?: ReactNode }) {
  const { changePassword, loggingOut } = useAuth();
  const id = useId();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const busy = pending || loggingOut;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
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

  const field = (
    key: string,
    label: string,
    value: string,
    set: (v: string) => void,
    auto: string,
    hint?: string,
  ) => (
    <div className="grid content-start gap-1.5">
      <Label htmlFor={`${id}-${key}`}>{label}</Label>
      <Input
        id={`${id}-${key}`}
        type="password"
        autoComplete={auto}
        required
        value={value}
        disabled={busy}
        onChange={(event) => set(event.target.value)}
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );

  return (
    <form className="grid gap-3" onSubmit={(event) => void submit(event)}>
      {field('current', 'Mật khẩu hiện tại', currentPassword, setCurrentPassword, 'current-password')}
      <div className="grid gap-3 sm:grid-cols-2">
        {field(
          'new',
          'Mật khẩu mới',
          newPassword,
          setNewPassword,
          'new-password',
          'Ít nhất 8 ký tự, gồm chữ và số.',
        )}
        {field('confirm', 'Nhập lại mật khẩu mới', confirmPassword, setConfirmPassword, 'new-password')}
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
          Đã đổi mật khẩu. Các phiên đăng nhập khác đã bị đăng xuất. (MSG-09)
        </p>
      )}
      <div className="mt-1 flex flex-wrap justify-between gap-2">
        {secondary ?? <span />}
        <Button type="submit" disabled={busy}>
          {pending ? 'Đang đổi mật khẩu…' : 'Đổi mật khẩu'}
        </Button>
      </div>
    </form>
  );
}
