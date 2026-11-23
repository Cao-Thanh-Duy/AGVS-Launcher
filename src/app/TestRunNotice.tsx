import { AlertDialog } from 'radix-ui';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { inTauri, invokeDesktop, listenDesktop } from '@/shared/lib/tauri';

interface TestRunRequest {
  exerciseId: string | null;
}

/**
 * LCH-07: giảng viên / Training Manager bấm "Chạy thử trong mô phỏng" ở Web Portal (W-08) → trình duyệt mở
 * `agvs-launcher://test-run`. Rust đưa Launcher lên trước và gửi `test-run-requested`; Launcher vừa được mở bằng
 * đường dẫn thì yêu cầu nằm chờ, lấy bằng `deep_link_take` khi giao diện dựng xong.
 * Bài nháp nằm ở mục Chạy thử trong mô phỏng (BR-30, phiên TEST_RUN), nên ở đây chỉ hướng dẫn bước tiếp theo.
 */
export function TestRunNotice() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!inTauri) return;
    const take = () =>
      void invokeDesktop<TestRunRequest | null>('deep_link_take')
        .then((request) => request && setOpen(true))
        .catch(() => undefined);
    take();
    const stop = listenDesktop<TestRunRequest>('test-run-requested', take);
    return () => void stop.then((unlisten) => unlisten());
  }, []);

  return (
    <AlertDialog.Root open={open} onOpenChange={setOpen}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-[60] animate-in bg-background/75 fade-in-0" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-[61] w-[min(28rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 animate-in rounded-[28px] bg-card p-7 shadow-float duration-300 fade-in-0 zoom-in-95">
          <AlertDialog.Title className="text-xl font-extrabold tracking-tight">
            Chạy thử bài từ Web Portal
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
            Đăng nhập bằng tài khoản đã soạn bài (nếu chưa), bấm Vào mô phỏng rồi mở mục Chạy thử. Lượt chạy
            thử được chấm điểm nhưng không tính vào kết quả của học viên.
          </AlertDialog.Description>
          <div className="mt-6 flex justify-end">
            <AlertDialog.Action asChild>
              <Button type="button">Đã hiểu</Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
