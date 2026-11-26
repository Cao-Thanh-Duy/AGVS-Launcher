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
            EnumWindows, GetWindow, GetWindowThreadProcessId, IsIconic, IsWindowVisible,
            PostMessageW, SetForegroundWindow, ShowWindow, GW_OWNER, SW_RESTORE, WM_CLOSE,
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

    unsafe extern "system" fn close_window(window: HWND, context: LPARAM) -> i32 {
        let context = &mut *(context as *mut CloseWindows<'_>);
        let mut pid = 0;
        GetWindowThreadProcessId(window, &mut pid);
        if context.processes.contains(&pid)
            && IsWindowVisible(window) != 0
            && GetWindow(window, GW_OWNER).is_null()
            && PostMessageW(window, WM_CLOSE, 0, 0) == 0
        {
            context.error = Some(io::Error::last_os_error());
        }
        1
    }

    struct FocusWindow<'a> {
        processes: &'a [u32],
        window: HWND,
    }

    unsafe extern "system" fn find_window(window: HWND, context: LPARAM) -> i32 {
        let context = &mut *(context as *mut FocusWindow<'_>);
        let mut pid = 0;
        GetWindowThreadProcessId(window, &mut pid);
        if context.processes.contains(&pid)
            && IsWindowVisible(window) != 0
            && GetWindow(window, GW_OWNER).is_null()
        {
            context.window = window;
            return 0; // dừng duyệt: đã thấy cửa sổ chính
        }
        1
    }

    /// Đưa cửa sổ chính của mô phỏng lên trước (bỏ thu nhỏ nếu cần). Launcher đang là cửa sổ người dùng vừa bấm nên
    /// Windows cho phép đổi cửa sổ trước.
    pub fn focus(processes: &[u32]) -> bool {
        let mut context = FocusWindow {
            processes,
            window: std::ptr::null_mut(),
        };
        // SAFETY: EnumWindows gọi callback đồng bộ, context sống tới hết lời gọi.
        unsafe {
            EnumWindows(
                Some(find_window),
                (&mut context as *mut FocusWindow<'_>) as LPARAM,
            );
            if context.window.is_null() {
                return false;
            }
            if IsIconic(context.window) != 0 {
                ShowWindow(context.window, SW_RESTORE);
            }
            SetForegroundWindow(context.window) != 0
        }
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

    pub fn focus(_processes: &[u32]) -> bool {
        false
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
