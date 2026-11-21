import { createHashRouter, Navigate } from 'react-router';

import { LoginPage, PasswordChangeRequiredPage } from '@/features/auth';
import { HelpPage } from '@/features/help';
import { HomePage } from '@/features/home';
import { SettingsPage } from '@/features/settings';
import { ComingSoon } from '@/shared/components/ComingSoon';
import { ROUTES } from '@/shared/constants/routes';

import { AppShell } from './AppShell';

// Hash router: app Tauri chạy từ file tĩnh, không có server để trả index.html cho mọi đường dẫn
export const router = createHashRouter([
  { path: '/', element: <Navigate to={ROUTES.login} replace /> },
  { path: ROUTES.login, element: <LoginPage /> },
  { path: ROUTES.profile, element: <PasswordChangeRequiredPage /> },
  {
    element: <AppShell />,
    children: [
      { path: ROUTES.home, element: <HomePage /> },
      { path: ROUTES.assignments, element: <ComingSoon title="Bài được giao" /> },
      { path: ROUTES.results, element: <ComingSoon title="Kết quả" /> },
      { path: ROUTES.vehicles, element: <ComingSoon title="Thư viện xe 360°" /> },
      { path: ROUTES.settings, element: <SettingsPage /> },
      { path: ROUTES.help, element: <HelpPage /> },
    ],
  },
  { path: '*', element: <Navigate to={ROUTES.login} replace /> },
]);
