import { CheckCircle2, Circle, LoaderCircle, LockKeyhole, TriangleAlert, UserRound, X } from 'lucide-react';
import { useId, useState, type FormEvent, type ReactElement } from 'react';
import { toApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/shared/lib/utils';

import { useAuth } from '../hooks/authContext';
import { ROLE_LABEL, type Session } from '../types';

export function ProfileDialog({
  trigger,
  onRequiredSuccess,
}: {
  trigger?: ReactElement;
  onRequiredSuccess?: () => void;
}) {
  const { session } = useAuth();
  const [open, setOpen] = useState(false);

  if (!session) return null;

  const user = session.user;
  const visible = user.mustChangePassword || open;
  return (
    <Dialog open={visible} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      {visible && <ProfileForm user={user} onRequiredSuccess={onRequiredSuccess} />}
    </Dialog>
  );
}

function ProfileForm({ user, onRequiredSuccess }: { user: Session['user']; onRequiredSuccess?: () => void }) {
  const { mustChangePassword: required } = user;
  const { changePassword, logout, loggingOut } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invalidCurrent, setInvalidCurrent] = useState(false);
  const id = useId();

  const requirements = [
    { label: 'Ít nhất 8 ký tự', met: [...next].length >= 8 },
    { label: 'Có chữ hoa', met: /\p{Lu}/u.test(next) },
    { label: 'Có chữ thường', met: /\p{Ll}/u.test(next) },
    { label: 'Có chữ số', met: /\p{Nd}/u.test(next) },
    { label: 'Khác mật khẩu hiện tại', met: Boolean(current && next && next !== current) },
  ];
  const mismatch = confirmation !== '' && confirmation !== next;
  const canSubmit = requirements.every(({ met }) => met) && confirmation === next && !pending && !loggingOut;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;

    setPending(true);
    setError(null);
    setInvalidCurrent(false);
    try {
      await changePassword({ currentPassword: current, newPassword: next });
      setCurrent('');
      setNext('');
      setConfirmation('');
      if (required) onRequiredSuccess?.();
      else setSaved(true);
    } catch (failure) {
      const apiError = toApiError(failure);
      if (apiError?.code === 'AUTH_INVALID') {
        setCurrent('');
        setInvalidCurrent(true);
        setError('Mật khẩu hiện tại không đúng');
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
    <DialogContent
      className={cn(!required && 'max-w-3xl')}
      showCloseButton={!required}
      closeDisabled={pending}
      onEscapeKeyDown={(event) => {
        if (required || pending) event.preventDefault();
      }}
      onInteractOutside={(event) => {
        if (required || pending) event.preventDefault();
      }}
    >
      <header className={cn('flex items-start gap-4 border-b px-6 py-5', !required && 'pr-14')}>
        <div className="grid size-11 shrink-0 place-items-center rounded-full border border-border bg-foreground/8 text-brand">
          {required ? <LockKeyhole aria-hidden="true" /> : <UserRound aria-hidden="true" />}
        </div>
        <div className="min-w-0 space-y-1">
          <DialogTitle>
            {required ? 'Bạn đang dùng mật khẩu tạm, hãy đổi trước khi tiếp tục' : 'Hồ sơ của bạn'}
          </DialogTitle>
          <DialogDescription>
            {required
              ? 'Đặt mật khẩu mới để vào trang chủ Launcher.'
              : 'Xem thông tin tài khoản và đổi mật khẩu Launcher.'}
          </DialogDescription>
        </div>
      </header>

      <div className={cn('grid gap-6 p-6', !required && 'sm:grid-cols-3')}>
        {!required && <ProfileDetails user={user} />}

        <form
          noValidate
          aria-busy={pending}
          onSubmit={(event) => void submit(event)}
          className={cn('flex min-w-0 flex-col gap-3', !required && 'sm:col-span-2')}
        >
          {!required && <h2 className="text-sm font-semibold">Đổi mật khẩu</h2>}
          <div className="space-y-2">
            <Label htmlFor={`${id}-current`}>Mật khẩu hiện tại</Label>
            <Input
              id={`${id}-current`}
              type="password"
              autoComplete="current-password"
              className="h-10"
              value={current}
              disabled={pending || loggingOut}
              aria-invalid={invalidCurrent || undefined}
              aria-describedby={invalidCurrent ? `${id}-error` : undefined}
              onChange={(event) => {
                setCurrent(event.target.value);
                setSaved(false);
                setInvalidCurrent(false);
                setError(null);
              }}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${id}-new`}>Mật khẩu mới</Label>
            <Input
              id={`${id}-new`}
              type="password"
              autoComplete="new-password"
              className="h-10"
              value={next}
              disabled={pending || loggingOut}
              aria-describedby={`${id}-requirements`}
              onChange={(event) => {
                setNext(event.target.value);
                setSaved(false);
              }}
            />
            <ul
              id={`${id}-requirements`}
              aria-label="Điều kiện mật khẩu mới"
              className="grid gap-x-4 gap-y-2 rounded-lg border bg-muted p-3 text-xs sm:grid-cols-2"
            >
              {requirements.map(({ label, met }) => (
                <li
                  key={label}
                  className={cn('flex items-center gap-2', met ? 'text-ok' : 'text-muted-foreground')}
                >
                  {met ? (
                    <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Circle className="size-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {label}
                    <span className="sr-only">{met ? ' (đạt)' : ' (chưa đạt)'}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${id}-confirm`}>Nhập lại mật khẩu mới</Label>
            <Input
              id={`${id}-confirm`}
              type="password"
              autoComplete="new-password"
              className="h-10"
              value={confirmation}
              disabled={pending || loggingOut}
              aria-invalid={mismatch || undefined}
              aria-describedby={mismatch ? `${id}-mismatch` : undefined}
              onChange={(event) => {
                setConfirmation(event.target.value);
                setSaved(false);
              }}
            />
            {mismatch && (
              <p id={`${id}-mismatch`} className="text-xs text-destructive">
                Mật khẩu nhập lại chưa khớp.
              </p>
            )}
          </div>

          {error && (
            <p
              id={`${id}-error`}
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
            >
              <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}
          {saved && <PasswordChangeNotice />}

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            {required && (
              <Button type="button" variant="secondary" onClick={logout} disabled={pending || loggingOut}>
                Đăng xuất
              </Button>
            )}
            <Button type="submit" disabled={!canSubmit}>
              {pending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
              {pending ? 'Đang đổi mật khẩu…' : 'Đổi mật khẩu'}
            </Button>
          </div>
        </form>
      </div>
    </DialogContent>
  );
}

function ProfileDetails({ user }: { user: Session['user'] }) {
  const fields = [
    ['Họ tên', user.fullName],
    ['Tên đăng nhập', user.username],
    ['Email', user.email ?? 'Chưa có'],
    ['Vai trò', ROLE_LABEL[user.role]],
    ...(user.role === 'TRAINEE' ? [['Lớp đã tham gia', 'Chưa có dữ liệu lớp']] : []),
  ];

  return (
    <section
      aria-label="Thông tin tài khoản"
      className="self-start rounded-2xl border border-border bg-background/25 p-4"
    >
      <dl className="space-y-4">
        {fields.map(([label, value]) => (
          <div key={label} className="space-y-1">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-sm font-medium wrap-anywhere select-text">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function PasswordChangeNotice({ onDismiss }: { onDismiss?: () => void }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border-ok/25 p-3 text-sm launcher-glass">
      <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-ok" aria-hidden="true" />
      <div role="status" className="flex-1">
        <p className="font-semibold text-ok">Lưu thành công</p>
        <p className="mt-1 text-muted-foreground">Các thiết bị khác đã bị đăng xuất</p>
      </div>
      {onDismiss && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Đóng thông báo"
              onClick={onDismiss}
            >
              <X aria-hidden="true" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Đóng thông báo</TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}
