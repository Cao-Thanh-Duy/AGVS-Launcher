import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

import { TooltipProvider } from '@/components/ui/tooltip';
import { AuthProvider } from '@/features/auth';
import { LauncherUpdateGate } from '@/features/launcher-update';

import { QuitGuard } from './QuitGuard';
import { TestRunNotice } from './TestRunNotice';

export function AppProviders({ children }: { children: ReactNode }) {
  // useState để QueryClient không bị tạo lại khi HMR/re-render
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <LauncherUpdateGate>
          <AuthProvider>
            {children}
            {/* cần biết tài khoản đang đăng nhập; yêu cầu đến lúc còn ở cổng cập nhật thì Rust giữ lại tới khi dựng xong */}
            <TestRunNotice />
          </AuthProvider>
        </LauncherUpdateGate>
        {/* ngoài cổng cập nhật: nút X phải hỏi được cả lúc đang kiểm tra / cài bản Launcher mới */}
        <QuitGuard />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
