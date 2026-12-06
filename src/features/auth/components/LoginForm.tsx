import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, TriangleAlert, UserRound } from 'lucide-react';
import { useEffect, useId, useState, type FormEvent } from 'react';

import { toApiError, type ApiError } from '@/api/client';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { formatDateTime } from '@/shared/lib/format';
import { cn } from '@/shared/lib/utils';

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

/** Biểu mẫu L-01. Gọi login() của AuthProvider (command Rust → Backend); thành công thì AuthProvider đổi phiên và router chuyển màn. */
export function LoginForm() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const { login } = useAuth();
  const [pending, setPending] = useState(false);
  const [cooldown, setCooldown] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const ids = { user: useId(), pass: useId(), remember: useId(), error: useId(), forgot: useId() };

  const errorText = error ? errorMessage(error) : null;
  const canSubmit = username.trim() !== '' && password !== '' && !pending && !cooldown;

  // Mất kết nối (MSG-19): khoá nút 5 giây rồi mở lại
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
    <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-3.5" noValidate>
      <div className="flex flex-col gap-[7px]">
        <Label htmlFor={ids.user}>Tên đăng nhập</Label>
        <div className="group relative">
          <UserRound className={iconClass} aria-hidden="true" />
          <Input
            id={ids.user}
            autoFocus
            autoComplete="username"
            placeholder="Nhập tên đăng nhập"
            className="pl-12"
            value={username}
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

      <div className="flex flex-col gap-[7px]">
        <Label htmlFor={ids.pass}>Mật khẩu</Label>
        <div className="group relative">
          <LockKeyhole className={iconClass} aria-hidden="true" />
          <Input
            id={ids.pass}
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="••••••••"
            className={cn('pr-14 pl-12', !showPassword && password && 'tracking-[0.12em]')}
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
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-2 my-auto grid size-[38px] place-items-center rounded-full text-muted-foreground transition-[color,background,transform] duration-200 hover:bg-foreground/[0.07] hover:text-foreground active:scale-90 [&_svg]:size-[17px]"
          >
            {showPassword ? <EyeOff /> : <Eye />}
          </button>
        </div>
      </div>

      <div className="mt-0.5 flex items-center justify-between text-[13px] font-medium">
        <label htmlFor={ids.remember} className="flex cursor-pointer items-center gap-2.5">
          <Switch id={ids.remember} checked={remember} disabled={pending} onCheckedChange={setRemember} />
          Ghi nhớ đăng nhập
        </label>
        <button
          type="button"
          aria-expanded={showForgot}
          aria-controls={ids.forgot}
          onClick={() => setShowForgot((v) => !v)}
          className="font-semibold underline-offset-4 transition-colors hover:underline"
        >
          Quên mật khẩu?
        </button>
      </div>

      {/* Lưới 0fr → 1fr để khối gợi ý mở ra mượt (không cần đo chiều cao) */}
      <div
        id={ids.forgot}
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-500 ease-out-expo',
          showForgot ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <p className="overflow-hidden text-xs leading-5 text-muted-foreground">
          Launcher không tự khôi phục mật khẩu. Liên hệ giảng viên hoặc quản trị viên để được cấp mật khẩu
          tạm.
        </p>
      </div>

      <button
        type="submit"
        disabled={!canSubmit}
        className="group mt-2 flex h-[60px] items-center justify-between rounded-full bg-primary pr-2 pl-7 text-base font-bold text-primary-foreground shadow-cta transition-[transform,opacity,box-shadow] duration-300 outline-none hover:shadow-[0_14px_30px_rgb(14_15_17/0.3)] focus-visible:ring-[3px] focus-visible:ring-ring/40 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
      >
        {pending ? 'Đang đăng nhập…' : 'Đăng nhập'}
        <span className="grid size-11 place-items-center rounded-full bg-primary-foreground text-primary transition-transform duration-500 ease-spring group-enabled:group-hover:translate-x-0.5 group-enabled:group-hover:-rotate-45">
          {pending ? (
            <LoaderCircle className="size-[17px] animate-spin" />
          ) : (
            <ArrowRight className="size-[17px] stroke-[2.2]" />
          )}
        </span>
      </button>

      {errorText && (
        <p
          id={ids.error}
          role="alert"
          className="flex animate-in items-start gap-2.5 rounded-2xl bg-destructive-soft px-4 py-3 text-sm text-destructive duration-300 fade-in-0 slide-in-from-top-1 [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0"
        >
          <TriangleAlert />
          {errorText}
        </p>
      )}
    </form>
  );
}

const iconClass =
  'pointer-events-none absolute inset-y-0 left-5 z-10 my-auto size-[17px] text-muted-foreground transition-colors duration-300 group-focus-within:text-foreground';
