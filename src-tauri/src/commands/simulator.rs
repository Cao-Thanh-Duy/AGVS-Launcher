use std::{io, time::Duration};
use tokio::time::{sleep, Instant};

#[cfg(windows)]
mod platform {
    use std::{io, mem::size_of};
    use windows_sys::Win32::{
        Foundation::{CloseHandle, ERROR_NO_MORE_FILES, HWND, INVALID_HANDLE_VALUE, LPARAM},
        System::{
            Diagnostics::ToolHelp::{
                CreateToolhelp32Snapshot, Process32FirstW, Process32NextW, PROCESSENTRY32W,
                TH32CS_SNAPPROCESS,
            },
            RemoteDesktop::ProcessIdToSessionId,
        },
        UI::WindowsAndMessaging::{
            EnumWindows, FlashWindowEx, GetForegroundWindow, GetWindow, GetWindowThreadProcessId,
            IsIconic, IsWindowVisible, PostMessageW, SetForegroundWindow, ShowWindowAsync,
            FLASHWINFO, FLASHW_TRAY, GW_OWNER, SW_RESTORE, WM_CLOSE,
        },
    };

    pub fn running_processes() -> io::Result<Vec<u32>> {
        let mut session_id = 0;
        if unsafe { ProcessIdToSessionId(std::process::id(), &mut session_id) } == 0 {
            return Err(io::Error::last_os_error());
        }
        let snapshot = unsafe { CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0) };
        if snapshot == INVALID_HANDLE_VALUE {
            return Err(io::Error::last_os_error());
        }

        let mut processes = Vec::new();
        let mut entry = PROCESSENTRY32W {
            dwSize: size_of::<PROCESSENTRY32W>() as u32,
            ..PROCESSENTRY32W::default()
        };
        let mut has_entry = unsafe { Process32FirstW(snapshot, &mut entry) };
        while has_entry != 0 {
            let end = entry
                .szExeFile
                .iter()
                .position(|ch| *ch == 0)
                .unwrap_or(entry.szExeFile.len());
            if String::from_utf16_lossy(&entry.szExeFile[..end]).eq_ignore_ascii_case("AGVS.exe") {
                let mut process_session = 0;
                let found =
                    unsafe { ProcessIdToSessionId(entry.th32ProcessID, &mut process_session) };
                if found != 0 && process_session == session_id {
                    processes.push(entry.th32ProcessID);
                }
            }
            has_entry = unsafe { Process32NextW(snapshot, &mut entry) };
        }
        let error = io::Error::last_os_error();
        unsafe { CloseHandle(snapshot) };
        if error.raw_os_error() == Some(ERROR_NO_MORE_FILES as i32) {
            Ok(processes)
        } else {
            Err(error)
        }
    }

    struct CloseWindows<'a> {
        processes: &'a [u32],
        error: Option<io::Error>,
    }

    unsafe fn is_client_window(window: HWND, processes: &[u32]) -> bool {
        let mut pid = 0;
        GetWindowThreadProcessId(window, &mut pid);
        processes.contains(&pid)
            && IsWindowVisible(window) != 0
            && GetWindow(window, GW_OWNER).is_null()
    }

    unsafe extern "system" fn close_window(window: HWND, context: LPARAM) -> i32 {
        let context = &mut *(context as *mut CloseWindows<'_>);
        if is_client_window(window, context.processes) && PostMessageW(window, WM_CLOSE, 0, 0) == 0
        {
            context.error = Some(io::Error::last_os_error());
        }
        1
    }

    pub fn request_close(processes: &[u32]) -> io::Result<()> {
        let mut context = CloseWindows {
            processes,
            error: None,
        };
        // EnumWindows gọi callback đồng bộ. PID phải thuộc AGVS.exe trong phiên Windows hiện tại.
        if unsafe {
            EnumWindows(
                Some(close_window),
                (&mut context as *mut CloseWindows<'_>) as LPARAM,
            )
        } == 0
        {
            return Err(io::Error::last_os_error());
        }
        context.error.map_or(Ok(()), Err)
    }

    struct FocusWindow<'a> {
        processes: &'a [u32],
        result: Option<bool>,
    }

    unsafe extern "system" fn focus_window(window: HWND, context: LPARAM) -> i32 {
        let context = &mut *(context as *mut FocusWindow<'_>);
        if !is_client_window(window, context.processes) {
            return 1;
        }
        if IsIconic(window) != 0 {
            ShowWindowAsync(window, SW_RESTORE);
        }
        let focused = GetForegroundWindow() == window || SetForegroundWindow(window) != 0;
        if !focused {
            // Windows có thể từ chối chuyển focus. Báo hiệu trên taskbar để người dùng chọn cửa sổ.
            FlashWindowEx(&FLASHWINFO {
                cbSize: size_of::<FLASHWINFO>() as u32,
                hwnd: window,
                dwFlags: FLASHW_TRAY,
                uCount: 3,
                dwTimeout: 0,
            });
        }
        context.result = Some(focused);
        0
    }

    pub fn focus(processes: &[u32]) -> Option<bool> {
        let mut context = FocusWindow {
            processes,
            result: None,
        };
        // Dừng duyệt khi đã thấy cửa sổ chính của một tiến trình Unity.
        unsafe {
            EnumWindows(
                Some(focus_window),
                (&mut context as *mut FocusWindow<'_>) as LPARAM,
            )
        };
        context.result
    }
}

#[cfg(not(windows))]
mod platform {
    use std::io;

    pub fn running_processes() -> io::Result<Vec<u32>> {
        Ok(Vec::new())
    }

    pub fn request_close(_processes: &[u32]) -> io::Result<()> {
        Ok(())
    }

    pub fn focus(_processes: &[u32]) -> Option<bool> {
        None
    }
}

pub use platform::{focus, running_processes};

pub async fn close(processes: &[u32]) -> io::Result<()> {
    if processes.is_empty() {
        return Ok(());
    }
    platform::request_close(processes)?;
    let deadline = Instant::now() + Duration::from_secs(10);
    loop {
        let running = running_processes()?;
        if !running.iter().any(|pid| processes.contains(pid)) {
            return Ok(());
        }
        if Instant::now() >= deadline {
            return Err(io::Error::from(io::ErrorKind::TimedOut));
        }
        sleep(Duration::from_millis(250)).await;
    }
}
