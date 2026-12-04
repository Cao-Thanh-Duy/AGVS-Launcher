import { Server } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Navigate } from 'react-router';

import { WindowFrame } from '@/components/layout/WindowFrame';
import { StatusPill } from '@/shared/components/StatusPill';
import { env } from '@/shared/constants/env';
import { MEDIA } from '@/shared/constants/media';
import { ROUTES } from '@/shared/constants/routes';
import { useServerStatus } from '@/shared/hooks/useServerStatus';
import { cn } from '@/shared/lib/utils';

import { LoginForm } from '../components/LoginForm';
import { useAuth } from '../hooks/authContext';

// Dải điều kiện ở chân màn: tự chuyển lần lượt, ảnh tàu bay đổi sắc theo (chỉ để giới thiệu, không gửi đi đâu).
const CONDITIONS = [
  { id: 'day', label: 'Ngày', filter: 'none' },
  { id: 'night', label: 'Đêm', filter: 'brightness(0.55) contrast(1.15) saturate(0.8)' },
  { id: 'rain', label: 'Mưa', filter: 'brightness(0.85) saturate(0.6) contrast(1.05)' },
  { id: 'fog', label: 'Sương mù', filter: 'blur(1.5px) contrast(0.7) brightness(1.12)' },
] as const;
const CYCLE_MS = 3200;

/** Màn đăng nhập L-01: trái giới thiệu (xe kéo đẩy lùi A320), phải thẻ biểu mẫu. Đã đăng nhập → vào Home. */
export function LoginPage() {
  const { session, restoring } = useAuth();
  const server = useServerStatus();
  const [cond, setCond] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => setCond((i) => (i + 1) % CONDITIONS.length), CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [paused]);

  if (session)
    return <Navigate to={session.user.mustChangePassword ? ROUTES.passwordChange : ROUTES.home} replace />;

  const active = CONDITIONS[cond] ?? CONDITIONS[0];

  return (
    <WindowFrame className="gap-3 p-3">
      {/* Trái: giới thiệu */}
      <section className="relative flex min-w-0 flex-1 flex-col pt-3 pr-2 pb-2 pl-3.5">
        <div className="flex animate-[rise_.7s_var(--ease-out-expo)_both] items-center gap-3">
          <img src={MEDIA.brand.launcher} alt="" className="size-12 shrink-0 rounded-[20%] shadow-cta" />
          <p className="text-[22px] leading-tight font-extrabold tracking-tight xl:text-[26px]">
            Airport Ground Vehicle Simulation System
          </p>
        </div>

        <h1 className="mt-12 max-w-[600px] animate-[rise_.8s_var(--ease-out-expo)_.1s_both] text-[56px] leading-[1.02] font-extrabold tracking-[-0.03em]">
          Tập trước khi ra sân đỗ.
        </h1>
        <p className="mt-4 max-w-[420px] animate-[rise_.8s_var(--ease-out-expo)_.2s_both] text-[15px] leading-relaxed text-muted-foreground">
          Mô phỏng phương tiện mặt đất: đẩy lùi máy bay, kéo đoàn dolly, ngày đêm và mọi thời tiết.
        </p>

        <div className="relative min-h-0 flex-1">
          <div className="absolute inset-x-0 bottom-11 animate-[roll-in_1.4s_var(--ease-out-expo)_.25s_both]">
            <div className="animate-[float_6s_ease-in-out_infinite]">
              <img
                src={MEDIA.vehicles.pushbackA320}
                alt="Xe kéo F16D đẩy lùi máy bay A320"
                className="-ml-2.5 w-full drop-shadow-[0_26px_22px_rgb(0_0_0/0.16)] transition-[filter] duration-1000"
                style={{ filter: active.filter }}
              />
            </div>
            {/* Mưa rơi trước tàu bay khi chọn Mưa; nền sáng dùng hạt xám, nền tối dùng hạt sáng */}
            <div
              aria-hidden="true"
              className={cn(
                'rain-layer pointer-events-none absolute -inset-x-4 -top-48 bottom-0 transition-opacity duration-1000 [--rain-drop:rgb(70_88_106/0.6)] dark:[--rain-drop:rgb(215_228_240/0.7)]',
                active.id === 'rain' ? 'opacity-100' : 'opacity-0',
              )}
            />
            {/* Lớp sương phủ khi chọn Sương mù */}
            <div
              aria-hidden="true"
              className={cn(
                'pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-1000',
                active.id === 'fog' ? 'opacity-100' : 'opacity-0',
              )}
            >
              <div className="absolute inset-y-0 -left-1/4 w-[150%] animate-[fog-drift_9s_ease-in-out_infinite_alternate] bg-[radial-gradient(ellipse_at_center,rgb(255_255_255/0.75),transparent_65%)]" />
            </div>
            <span className="absolute -top-3 -left-2.5 flex animate-[rise_.6s_var(--ease-spring)_1.2s_both] items-center gap-2 rounded-full bg-card px-3 py-[7px] text-xs font-semibold shadow-soft">
              <span className="size-2 rounded-full bg-primary" />
              F16D đẩy lùi theo PB-01
            </span>
          </div>
        </div>

        <div
          role="group"
          aria-label="Điều kiện mô phỏng có trong bài"
          className="flex animate-[rise_.8s_var(--ease-out-expo)_.4s_both] gap-1.5"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {CONDITIONS.map((c, i) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={i === cond}
              onClick={() => setCond(i)}
              className={cn(
                'h-[30px] rounded-full px-3 text-xs font-semibold transition-[background,color,transform] duration-300 active:scale-95',
                i === cond ? 'bg-primary text-primary-foreground' : 'bg-secondary hover:bg-card',
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
      </section>

      {/* Phải: thẻ đăng nhập */}
      <section
        aria-label="Đăng nhập"
        className="flex w-[420px] shrink-0 animate-[rise_.9s_var(--ease-out-expo)_.15s_both] flex-col rounded-[28px] bg-card px-[34px] pt-7 pb-6 shadow-float"
      >
        <div className="flex items-center justify-between">
          <span className="flex h-8 items-center gap-2.5 rounded-full bg-secondary pr-1 pl-3 text-xs font-semibold text-foreground/80">
            <Server className="size-[15px]" aria-hidden="true" />
            Máy chủ
            <StatusPill
              tone={server.online ? 'ok' : 'error'}
              pulse={server.online}
              className="h-6 px-2.5 text-[11px]"
            >
              {server.label}
            </StatusPill>
          </span>
        </div>

        <div className="flex flex-1 flex-col justify-center gap-6">
          <div>
            <h2 className="text-[34px] font-extrabold tracking-tight">Đăng nhập</h2>
            <p className="mt-2 text-sm leading-normal text-muted-foreground">
              Dùng tài khoản đào tạo do trung tâm cấp.
            </p>
          </div>
          {restoring ? (
            <p role="status" className="flex items-center gap-2.5 text-sm text-muted-foreground">
              <span className="size-4 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-foreground" />
              Đang kiểm tra phiên đăng nhập…
            </p>
          ) : (
            <LoginForm />
          )}
        </div>

        <footer className="flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
          <span>Không bật Ghi nhớ trên máy dùng chung.</span>
          <span className="font-mono">v{env.appVersion}</span>
        </footer>
      </section>
    </WindowFrame>
  );
}
