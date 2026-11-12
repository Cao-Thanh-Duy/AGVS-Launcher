import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, TriangleAlert, UserRound } from 'lucide-react';
import { useEffect, useId, useState, type FormEvent } from 'react';

import { toApiError, type ApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatDateTime } from '@/shared/lib/format';

import { useAuth } from '../hooks/authContext';

// Lỗi hiển thị theo mã (Agent-Rules/01 §7), ngay dưới biểu mẫu.
const ERROR_TEXT: Record<string, string> = {
  AUTH_INVALID: 'Sai tên đăng nhập hoặc mật khẩu (MSG-01). Kiểm tra lại rồi thử tiếp.',
  AUTH_ACCOUNT_DISABLED: 'Tài khoản đã bị vô hiệu (MSG-02). Liên hệ quản trị viên.',
  AUTH_ROLE_NOT_ALLOWED: 'Vai trò này dùng Web Portal (MSG-30).',
  RATE_LIMITED: 'Thử quá nhiều lần, đợi 1 phút rồi thử lại.',
};
const NETWORK_ERROR = 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại. (MSG-19)';
const UNKNOWN_ERROR = 'Không thể đăng nhập lúc này. Vui lòng thử lại.';
const RETRY_DELAY_MS = 5_000;

function networkUnavailable(error: ApiError) {
  return error.code === 'AUTH_OFFLINE' || error.code === 'AUTH_UNAVAILABLE' || error.status === 503;
}

function errorMessage(error: ApiError): string {
  if (networkUnavailable(error)) return NETWORK_ERROR;
  if (error.code === 'AUTH_ACCOUNT_LOCKED') {
    const lockedUntil = error.details.find(({ field }) => field === 'lockedUntil')?.message;
    return lockedUntil && Number.isFinite(Date.parse(lockedUntil))
      ? `Tài khoản tạm khóa đến ${formatDateTime(lockedUntil)} (MSG-03). Vui lòng thử lại sau.`
      : 'Tài khoản tạm khóa (MSG-03). Vui lòng thử lại sau.';
  }
  return ERROR_TEXT[error.code] ?? error.message;
}

export function LoginForm() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const [pending, setPending] = useState(false);
  const [cooldown, setCooldown] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const ids = { user: useId(), pass: useId(), remember: useId(), error: useId() };

  const errorText = error ? errorMessage(error) : null;
  const canSubmit = username.trim() !== '' && password !== '' && !pending && !cooldown;

  useEffect(() => {
    if (!cooldown) return;
    const timer = window.setTimeout(() => setCooldown(false), RETRY_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setPending(true);
    setError(null);
    try {
      await login({ username: username.trim(), password, rememberMe: remember });
    } catch (failure) {
      const apiError = toApiError(failure) ?? { code: 'UNKNOWN', message: UNKNOWN_ERROR, details: [] };
      if (apiError.code === 'AUTH_INVALID') setPassword('');
      if (networkUnavailable(apiError)) setCooldown(true);
      setError(apiError);
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-3 sm:gap-4" noValidate>
      <div className="flex flex-col gap-1.5 sm:gap-2">
        <Label htmlFor={ids.user}>Tên đăng nhập</Label>
        <div className="relative">
          <UserRound
            className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id={ids.user}
            autoComplete="username"
            placeholder="vd. hv.k18.an"
            value={username}
            className="h-11 pl-11 sm:h-12"
            onChange={(e) => {
              setUsername(e.target.value);
              setError(null);
            }}
            disabled={pending}
            aria-invalid={error?.code === 'AUTH_INVALID' || undefined}
            aria-describedby={errorText ? ids.error : undefined}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5 sm:gap-2">
        <Label htmlFor={ids.pass}>Mật khẩu</Label>
        <div className="relative">
          <LockKeyhole
            className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id={ids.pass}
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="••••••••"
            className="h-11 pr-12 pl-11 sm:h-12"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError(null);
            }}
            disabled={pending}
            aria-invalid={error?.code === 'AUTH_INVALID' || undefined}
            aria-describedby={errorText ? ids.error : undefined}
          />
          <button
            type="button"
            disabled={pending}
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-1 grid w-10 place-items-center rounded-lg text-muted-foreground transition-colors hover:text-foreground [&_svg]:size-[18px]"
          >
            {showPassword ? <EyeOff /> : <Eye />}
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <Checkbox
            id={ids.remember}
            checked={remember}
            disabled={pending}
            onCheckedChange={(v) => setRemember(v === true)}
          />
          <Label htmlFor={ids.remember} className="font-normal">
            Ghi nhớ đăng nhập
          </Label>
        </div>
        <p className="pl-7 text-xs text-muted-foreground">Chỉ dùng trên máy cá nhân.</p>
      </div>

      <Button type="submit" className="mt-1 h-11 w-full sm:h-12" disabled={!canSubmit}>
        {pending ? (
          <>
            <LoaderCircle className="animate-spin" />
            Đang đăng nhập…
          </>
        ) : (
          <>
            Đăng nhập <ArrowRight aria-hidden="true" />
          </>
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
      <p className="text-xs leading-5 text-muted-foreground">
        Quên mật khẩu? Liên hệ giảng viên hoặc quản trị viên để được cấp mật khẩu tạm.
      </p>
    </form>
  );
}
