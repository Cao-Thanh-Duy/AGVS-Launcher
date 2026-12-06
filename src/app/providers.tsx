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
          <AuthProvider>{children}</AuthProvider>
        </LauncherUpdateGate>
        {/* ngoài cổng cập nhật: nút X phải hỏi được cả lúc đang kiểm tra / cài bản Launcher mới */}
        <QuitGuard />
        <TestRunNotice />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
