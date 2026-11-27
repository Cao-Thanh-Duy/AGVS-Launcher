import {
  AtSign,
  CircleCheck,
  IdCard,
  KeyRound,
  LogOut,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Navigate } from 'react-router';

import { Button } from '@/components/ui/button';
import { ROUTES } from '@/shared/constants/routes';

import { PasswordChangeForm } from '../components/PasswordChangeForm';
import { useAuth } from '../hooks/authContext';
import { ROLE_LABEL } from '../types';

/** "Nguyễn Văn An" → "NA". */
function initialsOf(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  return (
    ((parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '')).toUpperCase() ||
    '?'
  );
}

/**
 * P-01 Hồ sơ dạng trang trong khung chính (Duy 27/11: trang riêng thay thẻ nổi giữa màn hình): thẻ tài khoản (chỉ xem),
 * đổi mật khẩu, bảo mật và đăng xuất. Bắt buộc đổi mật khẩu lần đầu dùng màn riêng `ROUTES.passwordChange`.
 */
export function ProfilePage() {
  const { session, logout, loggingOut } = useAuth();
  if (!session) return <Navigate to={ROUTES.login} replace />;
  const { user } = session;

  const rows: { icon: LucideIcon; label: string; value: ReactNode }[] = [
    { icon: UserRound, label: 'Họ tên', value: user.fullName },
    { icon: IdCard, label: 'Tên đăng nhập', value: user.username },
    {
      icon: AtSign,
      label: 'Email',
      value: user.email ?? <span className="text-muted-foreground">Chưa có</span>,
    },
  ];

  return (
    <div className="flex h-full flex-col gap-[18px] overflow-y-auto pt-5 pr-5 pb-4">
      <header className="flex flex-col gap-1 pl-1">
        <h1 className="text-3xl font-extrabold tracking-tight">Hồ sơ</h1>
        <p className="text-sm text-muted-foreground">Tài khoản đào tạo và mật khẩu đăng nhập của bạn.</p>
      </header>

      <div className="grid max-w-5xl items-start gap-3.5 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
        <section
          aria-labelledby="profile-account"
          className="flex animate-[rise_.8s_var(--ease-out-expo)_both] flex-col overflow-hidden rounded-[28px] bg-card"
        >
          <div className="flex flex-col items-center gap-3 bg-primary px-5 pt-7 pb-5 text-center text-primary-foreground">
            <span
              aria-hidden="true"
              className="grid size-[72px] place-items-center rounded-full bg-primary-foreground text-2xl font-extrabold text-primary"
            >
              {initialsOf(user.fullName)}
            </span>
            <div className="flex flex-col gap-0.5">
              <h2 id="profile-account" className="text-lg font-bold">
                {user.fullName}
              </h2>
              <p className="text-sm opacity-70">{user.username}</p>
            </div>
            <span className="rounded-full bg-primary-foreground px-3 py-1 text-xs font-semibold text-primary">
              {ROLE_LABEL[user.role]}
            </span>
          </div>
          <dl className="flex flex-col gap-3.5 p-5 text-sm">
            {rows.map((r) => (
              <div key={r.label} className="flex items-start gap-3">
                <r.icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div className="flex min-w-0 flex-col gap-0.5">
                  <dt className="text-xs text-muted-foreground">{r.label}</dt>
                  <dd className="font-medium break-all">{r.value}</dd>
                </div>
              </div>
            ))}
            <p className="rounded-2xl bg-secondary px-4 py-3 text-xs text-muted-foreground">
              Họ tên, email và vai trò do trung tâm đào tạo quản lý. Cần sửa thì liên hệ giảng viên hoặc quản
              trị viên.
            </p>
          </dl>
        </section>

        <div className="flex flex-col gap-3.5">
          <Card
            icon={KeyRound}
            id="profile-password"
            title="Đổi mật khẩu"
            hint="Đổi xong, các phiên đăng nhập khác bị đăng xuất."
          >
            <PasswordChangeForm />
          </Card>
          <Card icon={ShieldCheck} id="profile-security" title="Bảo mật và phiên đăng nhập" delay=".1s">
            <ul className="flex flex-col gap-2.5 text-sm">
              {[
                'Mỗi tài khoản chỉ đăng nhập Launcher trên một máy tại một thời điểm.',
                '"Ghi nhớ đăng nhập" chỉ lưu trên máy này; dùng máy chung thì bỏ chọn và đăng xuất khi xong.',
                'Nhập sai mật khẩu 5 lần, tài khoản bị khoá 15 phút.',
                'Quên mật khẩu: liên hệ giảng viên hoặc quản trị viên để được cấp mật khẩu tạm.',
              ].map((t) => (
                <li key={t} className="flex gap-2.5">
                  <CircleCheck className="mt-0.5 size-4 shrink-0 text-ok" aria-hidden="true" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex justify-end border-t border-border pt-4">
              <Button variant="secondary" disabled={loggingOut} onClick={logout}>
                <LogOut /> Đăng xuất
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Card({
  icon: Icon,
  id,
  title,
  hint,
  delay = '.05s',
  children,
}: {
  icon: LucideIcon;
  id: string;
  title: string;
  hint?: string;
  delay?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-4 rounded-[28px] bg-card p-5"
      style={{ animation: `rise .8s var(--ease-out-expo) ${delay} both` }}
    >
      <header className="flex items-center gap-3">
        <span className="grid size-[38px] shrink-0 place-items-center rounded-full bg-secondary">
          <Icon className="size-[17px] stroke-[1.8]" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <h2 id={id} className="text-base font-bold">
            {title}
          </h2>
          {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
        </span>
      </header>
      {children}
    </section>
  );
}
