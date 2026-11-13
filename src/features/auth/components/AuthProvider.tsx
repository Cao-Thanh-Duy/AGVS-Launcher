import { AlertDialog } from 'radix-ui';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

import { toApiError, type ApiError } from '@/api/client';
import { Button } from '@/components/ui/button';

import { authApi } from '../api/authApi';
import { AuthContext } from '../hooks/authContext';
import type { LoginRequest, PasswordChange, Session } from '../types';

const SESSION_CHECK_MS = 30_000;

function sessionEndedMessage(error: ApiError) {
  let message = error.message;
  if (error.code === 'AUTH_SESSION_REPLACED') {
    message = 'Tài khoản của bạn vừa đăng nhập trên máy khác. Launcher này đã đăng xuất. (MSG-80)';
    if (!error.clientCloseFailed) {
      message += ' Nếu đang tập, phiên được lưu để gửi ở lần đăng nhập sau.';
    }
  } else if (error.code === 'AUTH_REFRESH_INVALID' || error.code === 'AUTH_REQUIRED') {
    message = 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại. (MSG-21)';
  }
  if (error.clientCloseFailed) message += ' Hãy đóng cửa sổ mô phỏng trên máy này.';
  return message;
}

/** UI chỉ giữ hồ sơ, Rust giữ và xoay token qua IPC. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [restoring, setRestoring] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const restoringRequest = useRef<Promise<Session | null> | null>(null);
  const logoutInProgress = useRef(false);
  const passwordInProgress = useRef(false);
  const pendingCheck = useRef<Promise<void> | null>(null);

  const handleSessionEnded = useCallback((error: unknown) => {
    const apiError = toApiError(error);
    if (!apiError?.sessionEnded) return false;
    setSession(null);
    setConfirmLogout(false);
    setNotice(sessionEndedMessage(apiError));
    return true;
  }, []);

  useEffect(() => {
    let active = true;
    restoringRequest.current ??= authApi.restore();
    void restoringRequest.current
      .then((restored) => {
        if (active) setSession(restored);
      })
      .catch((error: unknown) => {
        if (!active || handleSessionEnded(error)) return;
        const apiError = toApiError(error);
        setNotice(
          apiError?.code === 'AUTH_OFFLINE'
            ? 'Không kết nối được máy chủ để khôi phục phiên. (MSG-19)'
            : (apiError?.message ?? 'Không khôi phục được phiên đã ghi nhớ.'),
        );
      })
      .finally(() => {
        if (active) setRestoring(false);
      });
    return () => {
      active = false;
    };
  }, [handleSessionEnded]);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    let active = true;
    const check = () => {
      if (pendingCheck.current || logoutInProgress.current || passwordInProgress.current) return;
      pendingCheck.current = authApi
        .check()
        .then((current) => {
          if (active) setSession(current);
        })
        .catch((error: unknown) => {
          if (active) handleSessionEnded(error);
        })
        .finally(() => {
          pendingCheck.current = null;
        });
    };
    const timer = window.setInterval(check, SESSION_CHECK_MS);
    window.addEventListener('focus', check);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', check);
    };
  }, [userId, handleSessionEnded]);

  async function login(request: LoginRequest) {
    setSession(await authApi.login(request));
  }

  async function changePassword(request: PasswordChange) {
    passwordInProgress.current = true;
    try {
      await pendingCheck.current;
      setSession(await authApi.changePassword(request));
    } catch (error) {
      handleSessionEnded(error);
      throw error;
    } finally {
      passwordInProgress.current = false;
    }
  }

  async function logout(confirmed = false) {
    if (logoutInProgress.current) return;
    logoutInProgress.current = true;
    setLoggingOut(true);
    try {
      await pendingCheck.current;
      await authApi.logout(confirmed);
      setSession(null);
      setConfirmLogout(false);
    } catch (error) {
      if (handleSessionEnded(error)) return;
      const apiError = toApiError(error);
      if (apiError?.code === 'SIMULATOR_RUNNING') {
        setConfirmLogout(true);
      } else {
        setConfirmLogout(false);
        setNotice(apiError?.message ?? 'Không thể đăng xuất. Vui lòng thử lại.');
      }
    } finally {
      logoutInProgress.current = false;
      setLoggingOut(false);
    }
  }

  return (
    <AuthContext.Provider
      value={{ session, restoring, login, changePassword, logout: () => void logout(), loggingOut }}
    >
      {children}
      <AlertDialog.Root
        open={confirmLogout || notice !== null}
        onOpenChange={(open) => {
          if (!open && !loggingOut) {
            setConfirmLogout(false);
            setNotice(null);
          }
        }}
      >
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-[60] bg-background/75" />
          <AlertDialog.Content className="fixed top-1/2 left-1/2 z-[61] w-[min(28rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-[28px] bg-card p-7 shadow-float">
            <AlertDialog.Title className="text-xl font-extrabold tracking-tight">
              {confirmLogout ? 'Đăng xuất khi mô phỏng đang chạy' : 'Phiên đăng nhập'}
            </AlertDialog.Title>
            <AlertDialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
              {confirmLogout
                ? 'Đăng xuất sẽ đóng mô phỏng. Bài đang tập sẽ được lưu là Đã hủy với 0 điểm. (MSG-79)'
                : notice}
            </AlertDialog.Description>
            <div className="mt-5 flex justify-end gap-2">
              <AlertDialog.Cancel asChild>
                <Button type="button" variant="secondary" disabled={loggingOut}>
                  {confirmLogout ? 'Hủy' : 'Đã hiểu'}
                </Button>
              </AlertDialog.Cancel>
              {confirmLogout && (
                <Button type="button" onClick={() => void logout(true)} disabled={loggingOut}>
                  {loggingOut ? 'Đang đóng mô phỏng…' : 'Đăng xuất'}
                </Button>
              )}
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </AuthContext.Provider>
  );
}
