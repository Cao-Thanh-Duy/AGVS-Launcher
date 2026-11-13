import { AlertDialog } from 'radix-ui';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { invokeDesktop, listenDesktop } from '@/shared/lib/tauri';

/**
 * Thoát từ khay khi mô phỏng đang chạy (Rust gửi `quit-requested`) → hỏi MSG-79.
 * Xác nhận → Rust gửi WM_CLOSE cho Unity, đợi Unity lưu phiên ABORTED rồi thoát Launcher (BR-42).
 */
export function QuitGuard() {
  const [open, setOpen] = useState(false);
  const [quitting, setQuitting] = useState(false);

  useEffect(() => {
    const unlisten = listenDesktop('quit-requested', () => setOpen(true));
    return () => void unlisten.then((stop) => stop());
  }, []);

  const quit = () => {
    setQuitting(true);
    invokeDesktop('app_quit', { confirmed: true }).catch(() => setQuitting(false));
  };

  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => !quitting && setOpen(next)}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-[60] animate-in bg-background/75 fade-in-0" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-[61] w-[min(28rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 animate-in rounded-[28px] bg-card p-7 shadow-float duration-300 fade-in-0 zoom-in-95">
          <AlertDialog.Title className="text-xl font-extrabold tracking-tight">
            Thoát khi mô phỏng đang chạy
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
            Thoát Launcher sẽ đóng mô phỏng. Bài đang tập sẽ được lưu là Đã hủy với 0 điểm. (MSG-79)
          </AlertDialog.Description>
          <div className="mt-6 flex justify-end gap-2">
            <AlertDialog.Cancel asChild>
              <Button type="button" variant="secondary" disabled={quitting}>
                Ở lại
              </Button>
            </AlertDialog.Cancel>
            <Button type="button" onClick={quit} disabled={quitting}>
              {quitting ? 'Đang đóng mô phỏng…' : 'Thoát'}
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
