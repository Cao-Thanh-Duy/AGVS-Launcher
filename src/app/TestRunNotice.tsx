import { AlertDialog } from 'radix-ui';
import { useEffect, useState } from 'react';

import { toApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import { ROLE_LABEL, useAuth } from '@/features/auth';
import { inTauri, invokeDesktop, listenDesktop } from '@/shared/lib/tauri';

interface TestRunRequest {
  exerciseId: string | null;
  /** Tài khoản đang mở Portal; Portal bản cũ không gửi. */
  userId: string | null;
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
 * `agvs-launcher://test-run?exercise=<id phiên bản>&user=<id tài khoản Portal>`. Rust đưa Launcher lên trước và gửi `test-run-requested`; Launcher vừa
 * được mở bằng đường dẫn thì yêu cầu nằm chờ, lấy bằng `deep_link_take` khi giao diện dựng xong.
 * "Mở trong mô phỏng" chạy Unity kèm `--exercise=<id>`: Unity vào thẳng trang chi tiết bài nháp đó (phiên TEST_RUN, BR-30).
 * Launcher đang đăng nhập tài khoản khác, hoặc tài khoản Học viên (không có quyền chạy thử), thì hỏi đăng xuất trước (Duy 22/12).
 * Yêu cầu được giữ lại: đăng nhập đúng tài khoản xong thì hỏi mở mô phỏng tiếp.
 */
export function TestRunNotice() {
  const { session, restoring, logout, loggingOut } = useAuth();
  const [request, setRequest] = useState<TestRunRequest | null>(null);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // đã bấm đăng nhập / đăng xuất: nhường màn đăng nhập, hỏi lại khi có phiên
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    if (!inTauri) return;
    const take = () =>
      void invokeDesktop<TestRunRequest | null>('deep_link_take')
        .then((next) => {
          if (!next) return;
          setError(null);
          setSigningIn(false);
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

  // mô phỏng đang chạy thì AuthProvider hỏi thêm MSG-79; huỷ ở đó thì hộp này vẫn còn
  const signOut = () => {
    setError(null);
    setSigningIn(true);
    logout();
  };

  const user = session?.user;
  const isTrainee = user?.role === 'TRAINEE';
  const wrongAccount = Boolean(user && (isTrainee || (request?.userId && request.userId !== user.id)));
  const visible = request !== null && !restoring && (user ? !user.mustChangePassword : !signingIn);

  const title = !user
    ? 'Đăng nhập để chạy thử'
    : wrongAccount
      ? 'Launcher đang dùng tài khoản khác'
      : 'Chạy thử bài từ Web Portal';

  return (
    <AlertDialog.Root open={visible} onOpenChange={(next) => !next && setRequest(null)}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-[60] animate-in bg-background/75 fade-in-0" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-[61] w-[min(28rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 animate-in rounded-[28px] bg-card p-7 shadow-float duration-300 fade-in-0 zoom-in-95">
          <AlertDialog.Title className="text-xl font-extrabold tracking-tight">{title}</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
            {!user ? (
              'Đăng nhập Launcher bằng đúng tài khoản đang mở Web Portal, bài sẽ được mở tiếp.'
            ) : wrongAccount ? (
              <>
                Launcher đang đăng nhập{' '}
                <span className="font-semibold text-foreground">
                  {user.fullName} ({ROLE_LABEL[user.role]})
                </span>
                {isTrainee
                  ? ', vai trò này không chạy thử bài được. '
                  : ', khác với tài khoản đang mở Web Portal. '}
                Đăng xuất rồi đăng nhập bằng đúng tài khoản để chạy thử bài này.
              </>
            ) : (
              <>
                {request?.exerciseId
                  ? 'Mở bản mô phỏng và vào thẳng bài nháp vừa lưu. '
                  : 'Mở bản mô phỏng rồi vào mục Bài nháp. '}
                Lượt chạy thử được chấm điểm nhưng không tính vào kết quả của học viên.
              </>
            )}
          </AlertDialog.Description>
          {error && !wrongAccount && user && (
            <p role="alert" className="mt-4 rounded-2xl bg-warn-soft px-4 py-3 text-sm leading-6 text-warn">
              {error}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <AlertDialog.Cancel asChild>
              <Button type="button" variant="secondary" disabled={loggingOut}>
                Để sau
              </Button>
            </AlertDialog.Cancel>
            {!user ? (
              <Button type="button" onClick={() => setSigningIn(true)}>
                Đăng nhập
              </Button>
            ) : wrongAccount ? (
              <Button type="button" onClick={signOut} disabled={loggingOut}>
                {loggingOut ? 'Đang đăng xuất…' : 'Đăng xuất'}
              </Button>
            ) : (
              <Button type="button" onClick={open} disabled={opening}>
                {opening ? 'Đang mở…' : 'Mở trong mô phỏng'}
              </Button>
            )}
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
