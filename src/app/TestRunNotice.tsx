import { AlertDialog } from 'radix-ui';
import { useEffect, useState } from 'react';

import { toApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import { inTauri, invokeDesktop, listenDesktop } from '@/shared/lib/tauri';

interface TestRunRequest {
  exerciseId: string | null;
}

// lỗi client_launch thường gặp khi mở từ Web → câu báo kèm việc làm tiếp
const LAUNCH_ERROR_TEXT: Record<string, string> = {
  AUTH_REQUIRED:
    'Bạn chưa đăng nhập Launcher. Đăng nhập bằng tài khoản đã soạn bài rồi bấm lại Mở trong mô phỏng.',
  CLIENT_ALREADY_RUNNING:
    'Mô phỏng đang mở. Trong mô phỏng, vào mục Bài nháp và bấm Tải lại để thấy bản vừa lưu.',
  CLIENT_NOT_INSTALLED: 'Máy này chưa cài bản mô phỏng. Vào Trang chủ bấm Tải, cài xong thì mở lại từ Web.',
};

/**
 * LCH-07 / LCH-08: giảng viên / Training Manager bấm "Chạy thử" ở Web Portal (W-08) → trình duyệt mở
 * `agvs-launcher://test-run?exercise=<id phiên bản>`. Rust đưa Launcher lên trước và gửi `test-run-requested`; Launcher vừa
 * được mở bằng đường dẫn thì yêu cầu nằm chờ, lấy bằng `deep_link_take` khi giao diện dựng xong.
 * "Mở trong mô phỏng" chạy Unity kèm `--exercise=<id>`: Unity vào thẳng trang chi tiết bài nháp đó (phiên TEST_RUN, BR-30).
 */
export function TestRunNotice() {
  const [request, setRequest] = useState<TestRunRequest | null>(null);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!inTauri) return;
    const take = () =>
      void invokeDesktop<TestRunRequest | null>('deep_link_take')
        .then((next) => {
          if (!next) return;
          setError(null);
          setRequest(next);
        })
        .catch(() => undefined);
    take();
    const stop = listenDesktop<TestRunRequest>('test-run-requested', take);
    return () => void stop.then((unlisten) => unlisten());
  }, []);

  const open = () => {
    setOpening(true);
    setError(null);
    invokeDesktop<number>('client_launch', { request: { exerciseId: request?.exerciseId ?? null } })
      .then(() => setRequest(null))
      .catch((failure: unknown) => {
        const apiError = toApiError(failure);
        setError(
          (apiError && LAUNCH_ERROR_TEXT[apiError.code]) ??
            apiError?.message ??
            'Không mở được bản mô phỏng. Hãy thử lại từ Trang chủ.',
        );
      })
      .finally(() => setOpening(false));
  };

  return (
    <AlertDialog.Root open={request !== null} onOpenChange={(next) => !next && setRequest(null)}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-[60] animate-in bg-background/75 fade-in-0" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-[61] w-[min(28rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 animate-in rounded-[28px] bg-card p-7 shadow-float duration-300 fade-in-0 zoom-in-95">
          <AlertDialog.Title className="text-xl font-extrabold tracking-tight">
            Chạy thử bài từ Web Portal
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
            {request?.exerciseId
              ? 'Mở bản mô phỏng và vào thẳng bài nháp vừa lưu. '
              : 'Mở bản mô phỏng rồi vào mục Bài nháp. '}
            Lượt chạy thử được chấm điểm nhưng không tính vào kết quả của học viên.
          </AlertDialog.Description>
          {error && (
            <p role="alert" className="mt-4 rounded-2xl bg-warn-soft px-4 py-3 text-sm leading-6 text-warn">
              {error}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <AlertDialog.Cancel asChild>
              <Button type="button" variant="secondary">
                Để sau
              </Button>
            </AlertDialog.Cancel>
            <Button type="button" onClick={open} disabled={opening}>
              {opening ? 'Đang mở…' : 'Mở trong mô phỏng'}
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
