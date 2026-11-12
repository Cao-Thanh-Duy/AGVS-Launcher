import { Navigate } from 'react-router';

import { TitleBar } from '@/components/layout/TitleBar';
import { ApronBackdrop } from '@/shared/components/ApronBackdrop';
import { ROUTES } from '@/shared/constants/routes';

import { LoginForm } from '../components/LoginForm';
import { useAuth } from '../hooks/authContext';

export function LoginPage() {
  const { session, restoring } = useAuth();

  if (session) {
    return <Navigate to={session.user.mustChangePassword ? ROUTES.profile : ROUTES.home} replace />;
  }

  return (
    <div className="launcher-login relative isolate h-full overflow-hidden">
      <ApronBackdrop />
      <TitleBar />

      <main className="h-full launcher-scroll overflow-y-auto">
        <div className="mx-auto grid min-h-full w-full max-w-6xl items-center gap-4 px-5 pt-22 pb-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,26rem)] lg:gap-12 lg:pt-24 lg:pb-12">
          <div className="min-h-60 self-start pt-3 lg:min-h-0 lg:pt-12">
            <p className="text-xs font-medium tracking-widest text-brand">BLISS-FOX F16D</p>
            <p className="mt-3 max-w-lg text-4xl leading-tight font-medium tracking-tight text-balance sm:text-5xl lg:text-6xl xl:text-7xl">
              Mô phỏng sân đỗ
            </p>
          </div>

          <section aria-labelledby="sign-in-heading" className="rounded-3xl p-5 launcher-glass sm:p-8">
            <h1 id="sign-in-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Đăng nhập
            </h1>
            <p className="mt-1.5 mb-4 text-sm text-muted-foreground sm:mt-2 sm:mb-6">
              Dùng tài khoản AGVS của bạn.
            </p>
            {restoring ? (
              <p role="status" className="text-sm text-muted-foreground">
                Đang kiểm tra phiên đăng nhập…
              </p>
            ) : (
              <LoginForm />
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
