import { AlertDialog } from 'radix-ui';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { invokeDesktop, listenDesktop } from '@/shared/lib/tauri';

/** `choose`: nút X hỏi thu nhỏ hay thoát · `confirm`: MSG-79 khi mô phỏng đang chạy. */
type Step = 'choose' | 'confirm' | null;

/**
 * Đóng Launcher.
 * - Nút X / Alt+F4 (Rust gửi `close-requested`) → hỏi thu nhỏ xuống khay (chạy nền) hay thoát hẳn (Duy 17/11).
 * - Thoát hẳn khi mô phỏng đang chạy (Rust trả SIMULATOR_RUNNING) hoặc Thoát ở khay (`quit-requested`) → hỏi MSG-79.
 *   Xác nhận → Rust gửi WM_CLOSE cho Unity, đợi Unity lưu phiên ABORTED rồi thoát Launcher (BR-42).
 */
export function QuitGuard() {
  const [step, setStep] = useState<Step>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const stops = [
      listenDesktop('close-requested', () => setStep('choose')),
      listenDesktop('quit-requested', () => setStep('confirm')),
    ];
    return () => stops.forEach((stop) => void stop.then((unlisten) => unlisten()));
  }, []);

  const hide = () => {
    setStep(null);
    void invokeDesktop('app_hide');
  };

  const quit = (confirmed: boolean) => {
    setBusy(true);
    invokeDesktop('app_quit', { confirmed }).catch((error: unknown) => {
      setBusy(false);
      // mô phỏng đang chạy: thoát sẽ đóng Unity → hỏi lại MSG-79
      if ((error as { code?: string } | null)?.code === 'SIMULATOR_RUNNING') setStep('confirm');
    });
  };

  const choosing = step === 'choose';
  return (
    <AlertDialog.Root open={step !== null} onOpenChange={(next) => !busy && !next && setStep(null)}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-[60] animate-in bg-background/75 fade-in-0" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-[61] w-[min(28rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 animate-in rounded-[28px] bg-card p-7 shadow-float duration-300 fade-in-0 zoom-in-95">
          <AlertDialog.Title className="text-xl font-extrabold tracking-tight">
            {choosing ? 'Đóng AGVS Launcher?' : 'Thoát khi mô phỏng đang chạy'}
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
            {choosing
              ? 'Thu nhỏ xuống khay để Launcher tiếp tục chạy nền (mở lại bằng icon AGVS ở góc phải thanh tác vụ), hoặc thoát hẳn.'
              : 'Thoát Launcher sẽ đóng mô phỏng. Bài đang tập sẽ được lưu là Đã hủy với 0 điểm. (MSG-79)'}
          </AlertDialog.Description>
          <div className="mt-6 flex justify-end gap-2">
            {choosing ? (
              <>
                <Button type="button" variant="secondary" onClick={() => quit(false)} disabled={busy}>
                  Thoát hẳn
                </Button>
                <Button type="button" onClick={hide} disabled={busy}>
                  Thu nhỏ xuống khay
                </Button>
              </>
            ) : (
              <>
                <AlertDialog.Cancel asChild>
                  <Button type="button" variant="secondary" disabled={busy}>
                    Ở lại
                  </Button>
                </AlertDialog.Cancel>
                <Button type="button" onClick={() => quit(true)} disabled={busy}>
                  {busy ? 'Đang đóng mô phỏng…' : 'Thoát'}
                </Button>
              </>
            )}
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
