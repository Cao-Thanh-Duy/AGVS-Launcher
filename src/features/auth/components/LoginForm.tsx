import { Eye, EyeOff, LoaderCircle, TriangleAlert } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';

import { toApiError, type ApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatDateTime } from '@/shared/lib/format';

import { useLogin } from '../api/authApi';
import type { Session } from '../types';

// Lỗi hiển thị theo mã (Agent-Rules/01 §7), ngay dưới biểu mẫu.
const ERROR_TEXT: Record<string, string> = {
  AUTH_INVALID: 'Sai tên đăng nhập hoặc mật khẩu (MSG-01). Kiểm tra lại rồi thử tiếp.',
  AUTH_ACCOUNT_DISABLED: 'Tài khoản đã bị vô hiệu (MSG-02). Liên hệ quản trị viên.',
  AUTH_ROLE_NOT_ALLOWED: 'Vai trò này dùng Web Portal (MSG-30).',
  RATE_LIMITED: 'Thử quá nhiều lần, đợi 1 phút rồi thử lại.',
};
const NETWORK_ERROR = 'Không kết nối được máy chủ — kiểm tra mạng rồi thử lại.';
const UNKNOWN_ERROR = 'Không thể đăng nhập lúc này. Vui lòng thử lại.';

function errorMessage(error: ApiError | null): string {
  if (!error) return NETWORK_ERROR;
  if (error.code === 'AUTH_ACCOUNT_LOCKED') {
    return error.lockedUntil
      ? `Tài khoản tạm khóa đến ${formatDateTime(error.lockedUntil)} (MSG-03). Vui lòng thử lại sau.`
      : 'Tài khoản tạm khóa (MSG-03). Vui lòng thử lại sau.';
  }
  return ERROR_TEXT[error.code] ?? UNKNOWN_ERROR;
}

export function LoginForm({ onSuccess }: { onSuccess: (session: Session) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const login = useLogin();
  const ids = { user: useId(), pass: useId(), remember: useId(), error: useId() };

  const apiError = login.isError ? toApiError(login.error) : null;
  const errorText = login.isError ? errorMessage(apiError) : null;
  const canSubmit = username.trim() !== '' && password !== '' && !login.isPending;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    login.mutate(
      { username: username.trim(), password, rememberMe: remember },
      {
        onSuccess,
      },
    );
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-2.5">
        <Label htmlFor={ids.user}>Tên đăng nhập</Label>
        <Input
          id={ids.user}
          autoFocus
          autoComplete="username"
          placeholder="vd. hv.k18.an"
          value={username}
          onChange={(e) => {
            setUsername(e.target.value);
            login.reset();
          }}
          disabled={login.isPending}
          aria-invalid={apiError?.code === 'AUTH_INVALID' || undefined}
          aria-describedby={errorText ? ids.error : undefined}
        />
      </div>

      <div className="flex flex-col gap-2.5">
        <Label htmlFor={ids.pass}>Mật khẩu</Label>
        <div className="relative">
          <Input
            id={ids.pass}
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="••••••••"
            className="pr-12"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              login.reset();
            }}
            disabled={login.isPending}
            aria-invalid={apiError?.code === 'AUTH_INVALID' || undefined}
            aria-describedby={errorText ? ids.error : undefined}
          />
          <button
            type="button"
            disabled={login.isPending}
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-1 grid w-10 place-items-center rounded-lg text-muted-foreground transition-colors hover:text-foreground [&_svg]:size-[18px]"
          >
            {showPassword ? <EyeOff /> : <Eye />}
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2.5">
          <Checkbox
            id={ids.remember}
            checked={remember}
            disabled={login.isPending}
            onCheckedChange={(v) => setRemember(v === true)}
          />
          <Label htmlFor={ids.remember} className="font-normal">
            Ghi nhớ đăng nhập
          </Label>
        </div>
        <p className="pl-7 text-xs text-muted-foreground">Không chọn trên máy dùng chung.</p>
      </div>

      <p className="text-xs text-muted-foreground">
        Quên mật khẩu? Liên hệ giảng viên hoặc quản trị viên để được cấp mật khẩu tạm.
      </p>

      <Button type="submit" size="lg" className="mt-1 w-full" disabled={!canSubmit}>
        {login.isPending ? (
          <>
            <LoaderCircle className="animate-spin" />
            Đang đăng nhập…
          </>
        ) : (
          'Đăng nhập'
        )}
      </Button>

      {errorText && (
        <p
          id={ids.error}
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0"
        >
          <TriangleAlert />
          {errorText}
        </p>
      )}
    </form>
  );
}
