import { Eye, EyeOff, LoaderCircle, TriangleAlert } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';

import { toApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { useLogin } from '../api/authApi';
import type { Session } from '../types';

const REMEMBER_KEY = 'agvs.launcher.username';

// Lỗi hiển thị theo mã (AGENTS.md §7): nói chuyện gì xảy ra + làm gì tiếp
const ERROR_TEXT: Record<string, string> = {
  AUTH_INVALID: 'Sai tên đăng nhập hoặc mật khẩu. Kiểm tra lại, hoặc nhờ Instructor đặt lại mật khẩu.',
  AUTH_ROLE_NOT_ALLOWED: 'Launcher chỉ dành cho học viên. Instructor và Admin dùng Cổng quản trị trên web.',
};
const NETWORK_ERROR = 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.';

function readRemembered(): string {
  try {
    return localStorage.getItem(REMEMBER_KEY) ?? '';
  } catch {
    return '';
  }
}

function saveRemembered(username: string | null) {
  try {
    if (username) localStorage.setItem(REMEMBER_KEY, username);
    else localStorage.removeItem(REMEMBER_KEY);
  } catch {
    // WebView chặn bộ nhớ → bỏ qua, chỉ là tiện ích
  }
}

export function LoginForm({ onSuccess }: { onSuccess: (session: Session) => void }) {
  const remembered = readRemembered();
  const [username, setUsername] = useState(remembered);
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(remembered !== '');
  const [showPassword, setShowPassword] = useState(false);
  const login = useLogin();
  const ids = { user: useId(), pass: useId(), remember: useId(), error: useId() };

  const apiError = login.isError ? toApiError(login.error) : null;
  const errorText = login.isError ? (apiError && ERROR_TEXT[apiError.code]) || NETWORK_ERROR : null;
  const canSubmit = username.trim() !== '' && password !== '' && !login.isPending;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    login.mutate(
      { username: username.trim(), password },
      {
        onSuccess: (session) => {
          saveRemembered(remember ? session.username : null);
          onSuccess(session);
        },
      },
    );
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-2.5">
        <Label htmlFor={ids.user}>Tên đăng nhập</Label>
        <Input
          id={ids.user}
          autoFocus={!remembered}
          autoComplete="username"
          placeholder="vd. hv.k18.an"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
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
            autoFocus={!!remembered}
            autoComplete="current-password"
            placeholder="••••••••"
            className="pr-12"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={apiError?.code === 'AUTH_INVALID' || undefined}
            aria-describedby={errorText ? ids.error : undefined}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-1 grid w-10 place-items-center rounded-lg text-muted-foreground transition-colors hover:text-foreground [&_svg]:size-[18px]"
          >
            {showPassword ? <EyeOff /> : <Eye />}
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Checkbox id={ids.remember} checked={remember} onCheckedChange={(v) => setRemember(v === true)} />
          <Label htmlFor={ids.remember} className="font-normal text-muted-foreground">
            Ghi nhớ tên đăng nhập
          </Label>
        </div>
        <span className="text-xs text-muted-foreground">Quên mật khẩu? Hỏi Instructor</span>
      </div>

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
    </form>
  );
}
