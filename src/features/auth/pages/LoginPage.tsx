import { Navigate, useNavigate } from 'react-router';

import { TitleBar } from '@/components/layout/TitleBar';
import { Badge } from '@/components/ui/badge';
import { env } from '@/shared/constants/env';
import { MEDIA } from '@/shared/constants/media';
import { ROUTES } from '@/shared/constants/routes';
import { AgvsLogo, TugIcon } from '@/shared/icons/AgvsIcons';

import { LoginForm } from '../components/LoginForm';
import { useAuth } from '../hooks/authContext';

/** Màn đăng nhập: trái ảnh sân đỗ + thông điệp, phải biểu mẫu. Đã đăng nhập → vào Home. */
export function LoginPage() {
  const { session, login } = useAuth();
  const navigate = useNavigate();

  if (session) return <Navigate to={ROUTES.home} replace />;

  return (
    <div className="relative flex h-full">
      <TitleBar />

      {/* Trái: ảnh + thông điệp */}
      <section className="relative hidden flex-[1.25] overflow-hidden lg:block" aria-hidden="true">
        <img
          src={MEDIA.login}
          alt=""
          className="absolute inset-0 size-full scale-105 animate-[kenburns_24s_ease-in-out_infinite_alternate] object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/30 via-black/20 to-background" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />

        <div className="absolute top-8 left-10 flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-white/10 text-2xl text-brand backdrop-blur-md">
            <AgvsLogo />
          </span>
          <span className="leading-tight">
            <span className="block text-lg font-semibold">AGVS</span>
            <span className="block text-xs text-foreground/60">Launcher</span>
          </span>
        </div>

        <div className="absolute right-16 bottom-14 left-10 flex flex-col gap-5">
          <span className="text-xs font-semibold tracking-[0.2em] text-brand uppercase">
            Mô phỏng phương tiện mặt đất sân bay
          </span>
          <p className="max-w-xl text-5xl leading-[1.05] font-bold tracking-tight">
            Tập trước khi
            <br />
            ra sân đỗ thật.
          </p>
          <div className="flex flex-wrap gap-2">
            <Badge>
              <TugIcon /> BLISS-FOX F16D
            </Badge>
            <Badge>
              <TugIcon /> BLISS-FOX F4D
            </Badge>
            <Badge>12 kịch bản · 6 điều kiện</Badge>
          </div>
        </div>
      </section>

      {/* Phải: biểu mẫu */}
      <section className="relative flex flex-1 flex-col px-10 pt-16 pb-8 lg:max-w-[560px] lg:px-14">
        <div className="m-auto w-full max-w-[400px] animate-in duration-700 fade-in-0 slide-in-from-bottom-4">
          <h1 className="text-3xl font-semibold tracking-tight">Đăng nhập</h1>
          <p className="mt-2 mb-9 text-sm text-muted-foreground">
            Dùng tài khoản do Instructor cấp để vào bài tập của bạn.
          </p>
          <LoginForm
            onSuccess={(s) => {
              login(s);
              void navigate(ROUTES.home, { replace: true });
            }}
          />
        </div>

        <footer className="flex items-center justify-between text-xs text-muted-foreground">
          {/* Trạng thái máy chủ: giả lập — task sau đọc từ GET /health như AGVS_Web */}
          <span className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-ok shadow-[0_0_0_3px_rgb(46_229_157/0.2)]" />
            Máy chủ hoạt động
          </span>
          <span className="font-mono">Launcher v{env.appVersion}</span>
        </footer>
      </section>
    </div>
  );
}
