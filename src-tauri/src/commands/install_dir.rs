//! Thư mục cài bản mô phỏng (LCH-04): xem, mở trong Explorer, đổi sang thư mục khác (chuyển luôn bản đang cài), về mặc định.
//!
//! Mặc định `%LOCALAPPDATA%\AGVS\Client`. Chọn thư mục khác thì ghi vào `%LOCALAPPDATA%\AGVS\launcher-settings.json`
//! (`clientDir`). `client-status.json` của Unity vẫn ở `%LOCALAPPDATA%\AGVS` (không đổi theo thư mục cài).

use std::{
    fs, io,
    path::{Path, PathBuf},
};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, State};
use tauri_plugin_dialog::DialogExt;

use super::{auth::AuthError, client::ClientState, simulator};

const SETTINGS_FILE: &str = "launcher-settings.json";
const MANIFEST: &str = "installed.json";
/// Chọn thư mục đang có dữ liệu khác (vd. D:\Games) thì cài vào thư mục con này, không trộn file với thứ khác.
const SUBFOLDER: &str = "AGVS Client";

pub fn agvs_dir() -> io::Result<PathBuf> {
    std::env::var_os("LOCALAPPDATA")
        .map(|dir| PathBuf::from(dir).join("AGVS"))
        .ok_or_else(|| io::Error::new(io::ErrorKind::NotFound, "LOCALAPPDATA"))
}

fn default_dir() -> io::Result<PathBuf> {
    Ok(agvs_dir()?.join("Client"))
}

#[derive(Default, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
struct Settings {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    client_dir: Option<PathBuf>,
}

fn read_settings() -> Settings {
    agvs_dir()
        .ok()
        .and_then(|dir| fs::read_to_string(dir.join(SETTINGS_FILE)).ok())
        .and_then(|text| serde_json::from_str(&text).ok())
        .unwrap_or_default()
}

fn write_settings(settings: &Settings) -> io::Result<()> {
    let dir = agvs_dir()?;
    fs::create_dir_all(&dir)?;
    let json = serde_json::to_string_pretty(settings).map_err(io::Error::other)?;
    let temp = dir.join(format!("{SETTINGS_FILE}.tmp"));
    fs::write(&temp, json)?;
    fs::rename(temp, dir.join(SETTINGS_FILE))
}

/// Thư mục cài đang dùng: thư mục người dùng chọn (nếu đã chọn), không thì mặc định.
pub fn client_dir() -> io::Result<PathBuf> {
    match read_settings().client_dir {
        Some(dir) if dir.is_absolute() => Ok(dir),
        _ => default_dir(),
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallDirInfo {
    path: String,
    default_path: String,
    is_default: bool,
    /// Phiên bản đang cài trong thư mục này (null nếu chưa cài).
    installed_version: Option<String>,
    /// Dung lượng thư mục cài (byte).
    used_bytes: u64,
    /// Chỗ trống còn lại trên ổ chứa thư mục (null nếu không đọc được).
    free_bytes: Option<u64>,
}

fn dir_size(dir: &Path) -> u64 {
    let Ok(entries) = fs::read_dir(dir) else {
        return 0;
    };
    entries
        .flatten()
        .map(|entry| match entry.file_type() {
            Ok(kind) if kind.is_dir() => dir_size(&entry.path()),
            Ok(_) => entry.metadata().map(|m| m.len()).unwrap_or(0),
            Err(_) => 0,
        })
        .sum()
}

/// Thư mục tổ tiên gần nhất đang tồn tại (thư mục cài có thể chưa được tạo).
fn existing_ancestor(path: &Path) -> Option<&Path> {
    path.ancestors().find(|p| p.exists())
}

#[cfg(windows)]
pub(super) fn free_space(path: &Path) -> Option<u64> {
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::Storage::FileSystem::GetDiskFreeSpaceExW;

    let dir = existing_ancestor(path)?;
    let wide: Vec<u16> = dir.as_os_str().encode_wide().chain(Some(0)).collect();
    let mut free = 0u64;
    // SAFETY: chuỗi kết thúc bằng 0, con trỏ kết quả hợp lệ; hai tham số còn lại được phép null.
    let ok = unsafe {
        GetDiskFreeSpaceExW(
            wide.as_ptr(),
            &mut free,
            std::ptr::null_mut(),
            std::ptr::null_mut(),
        )
    };
    (ok != 0).then_some(free)
}

#[cfg(not(windows))]
pub(super) fn free_space(_path: &Path) -> Option<u64> {
    None
}

fn installed_version(dir: &Path) -> Option<String> {
    #[derive(Deserialize)]
    struct Manifest {
        version: String,
    }
    let text = fs::read_to_string(dir.join(MANIFEST)).ok()?;
    serde_json::from_str::<Manifest>(&text)
        .ok()
        .map(|m| m.version)
}

fn info() -> Result<InstallDirInfo, AuthError> {
    let path = client_dir()
        .map_err(|_| AuthError::new("CLIENT_IO", "Không tìm thấy thư mục dữ liệu của Windows."))?;
    let default = default_dir()
        .map_err(|_| AuthError::new("CLIENT_IO", "Không tìm thấy thư mục dữ liệu của Windows."))?;
    Ok(InstallDirInfo {
        is_default: same_path(&path, &default),
        installed_version: installed_version(&path),
        used_bytes: dir_size(&path),
        free_bytes: free_space(&path),
        path: path.to_string_lossy().into_owned(),
        default_path: default.to_string_lossy().into_owned(),
    })
}

fn same_path(a: &Path, b: &Path) -> bool {
    let norm = |p: &Path| {
        p.to_string_lossy()
            .trim_end_matches(['\\', '/'])
            .to_lowercase()
    };
    norm(a) == norm(b)
}

/// `inner` nằm trong `outer` (so không phân biệt hoa thường như Windows).
fn is_inside(inner: &Path, outer: &Path) -> bool {
    let outer = outer
        .to_string_lossy()
        .trim_end_matches(['\\', '/'])
        .to_lowercase();
    let inner = inner.to_string_lossy().to_lowercase();
    inner.starts_with(&format!("{outer}\\")) || inner.starts_with(&format!("{outer}/"))
}

/// Thư mục người dùng chọn → thư mục cài thật: dùng thẳng nếu trống / đã là thư mục cài AGVS / tên "AGVS Client",
/// còn lại thì thêm thư mục con "AGVS Client".
fn resolve_target(chosen: &Path) -> PathBuf {
    let is_client_dir = chosen
        .file_name()
        .is_some_and(|name| name.to_string_lossy().eq_ignore_ascii_case(SUBFOLDER));
    let empty = fs::read_dir(chosen)
        .map(|mut entries| entries.next().is_none())
        .unwrap_or(true);
    if is_client_dir || empty || chosen.join(MANIFEST).is_file() {
        chosen.to_path_buf()
    } else {
        chosen.join(SUBFOLDER)
    }
}

fn denied(message: &'static str) -> AuthError {
    AuthError::new("CLIENT_DIR_INVALID", message)
}

/// Kiểm tra ghi được: tạo thư mục + ghi thử một file (Program Files, ổ chỉ đọc… bị chặn ở đây).
fn check_writable(dir: &Path) -> Result<(), AuthError> {
    fs::create_dir_all(dir).map_err(|_| {
        denied("Không tạo được thư mục ở đây. Hãy chọn thư mục bạn có quyền ghi (không chọn Program Files).")
    })?;
    let probe = dir.join(".agvs-write-test");
    fs::write(&probe, b"ok").map_err(|_| {
        denied("Không ghi được vào thư mục này. Hãy chọn thư mục bạn có quyền ghi (không chọn Program Files).")
    })?;
    let _ = fs::remove_file(probe);
    Ok(())
}

fn copy_dir(from: &Path, to: &Path) -> io::Result<()> {
    fs::create_dir_all(to)?;
    for entry in fs::read_dir(from)? {
        let entry = entry?;
        let target = to.join(entry.file_name());
        if entry.file_type()?.is_dir() {
            copy_dir(&entry.path(), &target)?;
        } else {
            fs::copy(entry.path(), target)?;
        }
    }
    Ok(())
}

/// Chuyển bản cài sang thư mục mới: cùng ổ thì đổi tên (tức thì), khác ổ thì chép rồi xóa bản cũ.
/// Lỗi giữa chừng → xóa bản chép dở, bản cũ giữ nguyên.
fn move_install(from: &Path, to: &Path) -> Result<(), AuthError> {
    let fail = |message: &'static str| AuthError::new("CLIENT_DIR_MOVE_FAILED", message);
    // Gói tải dở không cần mang theo
    let _ = fs::remove_dir_all(from.join("downloads"));
    let target_empty = fs::read_dir(to)
        .map(|mut entries| entries.next().is_none())
        .unwrap_or(true);
    if target_empty {
        let _ = fs::remove_dir(to);
        if let Some(parent) = to.parent() {
            fs::create_dir_all(parent).map_err(|_| fail("Không tạo được thư mục cài mới."))?;
        }
        if fs::rename(from, to).is_ok() {
            return Ok(());
        }
    }
    if copy_dir(from, to).is_err() {
        let _ = fs::remove_dir_all(to);
        return Err(fail(
            "Không chép được bản mô phỏng sang thư mục mới (ổ đĩa đầy?). Bản cũ vẫn giữ nguyên.",
        ));
    }
    // Bản cũ có file bị khóa thì bỏ qua — bản mới đã đủ
    let _ = fs::remove_dir_all(from);
    Ok(())
}

fn change_to(target: PathBuf, state: &ClientState) -> Result<InstallDirInfo, AuthError> {
    let current = client_dir()
        .map_err(|_| AuthError::new("CLIENT_IO", "Không tìm thấy thư mục dữ liệu của Windows."))?;
    if same_path(&target, &current) {
        return info();
    }
    if !target.is_absolute() {
        return Err(denied("Thư mục không hợp lệ."));
    }
    if is_inside(&target, &current) || is_inside(&current, &target) {
        return Err(denied(
            "Không chọn thư mục nằm trong (hoặc chứa) thư mục cài hiện tại.",
        ));
    }
    if !simulator::running_processes()
        .unwrap_or_default()
        .is_empty()
    {
        return Err(AuthError::new(
            "SIMULATOR_RUNNING",
            "Đóng mô phỏng trước khi đổi thư mục cài.",
        ));
    }
    // Không đổi thư mục giữa lúc đang tải / cài bản mới
    let _guard = state.installing.try_lock().map_err(|_| {
        AuthError::new(
            "CLIENT_INSTALL_BUSY",
            "Đang cập nhật bản mô phỏng. Đợi cập nhật xong rồi đổi thư mục.",
        )
    })?;
    check_writable(&target)?;
    if current.join(MANIFEST).is_file() {
        move_install(&current, &target)?;
    }

    let default = default_dir()
        .map_err(|_| AuthError::new("CLIENT_IO", "Không tìm thấy thư mục dữ liệu của Windows."))?;
    let mut settings = read_settings();
    settings.client_dir = (!same_path(&target, &default)).then_some(target);
    write_settings(&settings).map_err(|_| {
        AuthError::new(
            "CLIENT_IO",
            "Không lưu được thư mục cài. Bản mô phỏng đã nằm ở thư mục mới.",
        )
    })?;
    info()
}

/// Thư mục cài đang dùng + bản đang cài + dung lượng + chỗ trống.
#[tauri::command]
pub async fn client_install_dir() -> Result<InstallDirInfo, AuthError> {
    tauri::async_runtime::spawn_blocking(info)
        .await
        .map_err(|_| AuthError::new("CLIENT_IO", "Không đọc được thư mục cài."))?
}

/// Mở thư mục cài trong File Explorer (tạo nếu chưa có).
#[tauri::command]
pub fn client_open_install_dir() -> Result<(), AuthError> {
    let dir =
        client_dir().map_err(|_| AuthError::new("CLIENT_IO", "Không tìm thấy thư mục cài."))?;
    let _ = fs::create_dir_all(&dir);
    std::process::Command::new("explorer")
        .arg(&dir)
        .spawn()
        .map(|_| ())
        .map_err(|_| AuthError::new("CLIENT_IO", "Không mở được File Explorer."))
}

/// Hộp chọn thư mục của Windows → đường dẫn sẽ cài (đã thêm "AGVS Client" nếu cần), chưa đổi gì.
/// Trả null khi người dùng bấm Hủy.
#[tauri::command]
pub async fn client_pick_install_dir(app: AppHandle) -> Result<Option<String>, AuthError> {
    let start = client_dir().ok();
    let picked = tauri::async_runtime::spawn_blocking(move || {
        let mut dialog = app
            .dialog()
            .file()
            .set_title("Chọn thư mục cài bản mô phỏng AGVS");
        if let Some(dir) = start.as_deref().and_then(existing_ancestor) {
            dialog = dialog.set_directory(dir);
        }
        dialog.blocking_pick_folder()
    })
    .await
    .map_err(|_| AuthError::new("CLIENT_IO", "Không mở được hộp chọn thư mục."))?;
    let Some(picked) = picked else {
        return Ok(None);
    };
    let chosen = picked
        .into_path()
        .map_err(|_| denied("Thư mục không hợp lệ."))?;
    Ok(Some(resolve_target(&chosen).to_string_lossy().into_owned()))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChangeRequest {
    /// Đường dẫn đích (từ `client_pick_install_dir`); null = về thư mục mặc định.
    path: Option<String>,
}

/// Đổi thư mục cài: kiểm tra quyền ghi, chuyển bản đang cài (nếu có) rồi lưu lựa chọn.
#[tauri::command]
pub async fn client_set_install_dir(
    app: AppHandle,
    request: ChangeRequest,
) -> Result<InstallDirInfo, AuthError> {
    let target = match request.path {
        Some(path) => PathBuf::from(path),
        None => default_dir().map_err(|_| {
            AuthError::new("CLIENT_IO", "Không tìm thấy thư mục dữ liệu của Windows.")
        })?,
    };
    tauri::async_runtime::spawn_blocking(move || {
        let state: State<'_, ClientState> = tauri::Manager::state(&app);
        change_to(target, &state)
    })
    .await
    .map_err(|_| AuthError::new("CLIENT_DIR_MOVE_FAILED", "Đổi thư mục bị gián đoạn."))?
}

/// Xóa phần bản mô phỏng trong thư mục cài: thư mục phiên bản ghi trong `installed.json`, `installed.json`, gói tải dở,
/// thư mục `*.staging`. Không đụng file khác người dùng để chung thư mục, không đụng dữ liệu Unity ở `%LOCALAPPDATA%\AGVS`
/// (kết quả chưa gửi, phiên). Thư mục cài trống sau khi xóa thì xóa luôn. Trả số byte đã giải phóng.
fn remove_client_files(dir: &Path) -> Result<u64, AuthError> {
    let fail = |message: &'static str| AuthError::new("CLIENT_UNINSTALL_FAILED", message);
    let before = dir_size(dir);
    // installed.json có mà không đọc được: dừng, không xóa gì — xóa nó đi thì bản cài thành file mồ côi, Launcher không gỡ được nữa
    if dir.join(MANIFEST).is_file() && installed_version(dir).is_none() {
        return Err(fail(
            "Thông tin bản cài bị hỏng nên không gỡ tự động được. Hãy xóa thư mục cài bằng tay.",
        ));
    }
    if let Some(version) = installed_version(dir) {
        // Phiên bản đã kiểm khi cài (chữ, số, dấu chấm, gạch ngang) — vẫn chặn "..", "\" phòng file bị sửa tay
        if version.contains("..") || version.contains(['\\', '/']) || version.is_empty() {
            return Err(fail(
                "Thông tin bản cài không hợp lệ. Hãy xóa thư mục cài bằng tay.",
            ));
        }
        let version_dir = dir.join(&version);
        if version_dir.exists() {
            fs::remove_dir_all(&version_dir).map_err(|_| {
                fail("Không xóa được bản mô phỏng (có file đang mở?). Đóng mô phỏng rồi thử lại.")
            })?;
        }
    }
    let _ = fs::remove_dir_all(dir.join("downloads"));
    if let Ok(entries) = fs::read_dir(dir) {
        for entry in entries.flatten() {
            if entry.file_name().to_string_lossy().ends_with(".staging") {
                let _ = fs::remove_dir_all(entry.path());
            }
        }
    }
    let _ = fs::remove_file(dir.join(format!("{MANIFEST}.tmp")));
    fs::remove_file(dir.join(MANIFEST))
        .or_else(|e| {
            if e.kind() == io::ErrorKind::NotFound {
                Ok(())
            } else {
                Err(e)
            }
        })
        .map_err(|_| fail("Không xóa được thông tin bản cài."))?;
    let _ = fs::remove_dir(dir); // chỉ xóa được khi đã trống
    Ok(before.saturating_sub(dir_size(dir)))
}

fn simulator_running() -> bool {
    !simulator::running_processes()
        .unwrap_or_default()
        .is_empty()
}

/// Gỡ bản mô phỏng (Cài đặt ▸ Gỡ bản mô phỏng). Không gỡ khi Unity đang mở hoặc đang tải / cài bản mới.
#[tauri::command]
pub async fn client_uninstall(app: AppHandle) -> Result<InstallDirInfo, AuthError> {
    tauri::async_runtime::spawn_blocking(move || {
        let state: State<'_, ClientState> = tauri::Manager::state(&app);
        if simulator_running() {
            return Err(AuthError::new(
                "SIMULATOR_RUNNING",
                "Đóng mô phỏng trước khi gỡ.",
            ));
        }
        let _guard = state.installing.try_lock().map_err(|_| {
            AuthError::new(
                "CLIENT_INSTALL_BUSY",
                "Đang cập nhật bản mô phỏng. Hủy hoặc đợi cập nhật xong rồi gỡ.",
            )
        })?;
        let dir =
            client_dir().map_err(|_| AuthError::new("CLIENT_IO", "Không tìm thấy thư mục cài."))?;
        remove_client_files(&dir)?;
        info()
    })
    .await
    .map_err(|_| AuthError::new("CLIENT_UNINSTALL_FAILED", "Gỡ bị gián đoạn."))?
}

/// `agvs-launcher.exe --remove-client`: bộ gỡ Launcher (NSIS, windows/hooks.nsh) gọi khi người dùng chọn xóa luôn bản mô phỏng.
/// Chạy không mở cửa sổ. Mã thoát: 0 đã xóa / không có gì để xóa, 1 mô phỏng đang chạy, 2 lỗi.
pub fn remove_client_cli() -> i32 {
    if simulator_running() {
        return 1;
    }
    match client_dir() {
        Ok(dir) if dir.exists() => remove_client_files(&dir).map_or(2, |_| 0),
        Ok(_) => 0,
        Err(_) => 2,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn thu_muc_ben_trong() {
        assert!(is_inside(
            Path::new(r"D:\Games\AGVS Client\1.0.0"),
            Path::new(r"D:\Games\AGVS Client")
        ));
        assert!(is_inside(
            Path::new(r"d:\games\agvs client\x"),
            Path::new(r"D:\Games\AGVS Client\")
        ));
        assert!(!is_inside(
            Path::new(r"D:\Games\AGVS Client2"),
            Path::new(r"D:\Games\AGVS Client")
        ));
    }

    #[test]
    fn cung_duong_dan() {
        assert!(same_path(Path::new(r"D:\A\B\"), Path::new(r"d:\a\b")));
        assert!(!same_path(Path::new(r"D:\A\B"), Path::new(r"D:\A\C")));
    }

    fn fake_install(dir: &Path) {
        fs::create_dir_all(dir.join("1.0.0").join("AGVS-Simulator")).unwrap();
        fs::write(
            dir.join("1.0.0").join("AGVS-Simulator").join("AGVS.exe"),
            b"exe",
        )
        .unwrap();
        fs::write(
            dir.join(MANIFEST),
            br#"{"version":"1.0.0","exe":"AGVS-Simulator\\AGVS.exe","sha256":"x"}"#,
        )
        .unwrap();
        fs::create_dir_all(dir.join("downloads")).unwrap();
        fs::write(dir.join("downloads").join("1.0.1.zip.part"), b"part").unwrap();
    }

    #[test]
    fn chuyen_ban_cai_sang_thu_muc_trong_va_thu_muc_co_san() {
        let base = std::env::temp_dir().join(format!("agvs-move-test-{}", std::process::id()));
        let _ = fs::remove_dir_all(&base);
        // Đích chưa có: đổi tên cả thư mục
        let from = base.join("old");
        let to = base.join("new").join(SUBFOLDER);
        fake_install(&from);
        assert!(move_install(&from, &to).is_ok());
        assert!(!from.exists());
        assert!(to
            .join("1.0.0")
            .join("AGVS-Simulator")
            .join("AGVS.exe")
            .is_file());
        assert_eq!(installed_version(&to).as_deref(), Some("1.0.0"));
        assert!(!to.join("downloads").exists(), "gói tải dở không mang theo");
        // Đích đã có file khác: chép vào rồi xóa bản cũ, không xóa file sẵn có
        let from2 = base.join("old2");
        let to2 = base.join("busy");
        fake_install(&from2);
        fs::create_dir_all(&to2).unwrap();
        fs::write(to2.join("keep.txt"), b"keep").unwrap();
        assert!(move_install(&from2, &to2).is_ok());
        assert!(!from2.exists());
        assert!(to2.join("keep.txt").is_file());
        assert_eq!(installed_version(&to2).as_deref(), Some("1.0.0"));
        assert!(dir_size(&to2) > 0);
        let _ = fs::remove_dir_all(base);
    }

    #[test]
    fn go_ban_mo_phong_chi_xoa_file_cua_launcher() {
        let base = std::env::temp_dir().join(format!("agvs-remove-test-{}", std::process::id()));
        let _ = fs::remove_dir_all(&base);
        // Thư mục chỉ có bản cài: xóa sạch, xóa luôn thư mục
        let only = base.join("only");
        fake_install(&only);
        fs::create_dir_all(only.join("1.0.1.staging")).unwrap();
        assert!(matches!(remove_client_files(&only), Ok(freed) if freed > 0));
        assert!(!only.exists());
        // Thư mục chung với file khác: giữ file khác, không còn bản cài
        let shared = base.join("shared");
        fake_install(&shared);
        fs::write(shared.join("ghi-chu.txt"), b"keep").unwrap();
        assert!(remove_client_files(&shared).is_ok());
        assert!(shared.join("ghi-chu.txt").is_file());
        assert!(!shared.join(MANIFEST).exists());
        assert!(!shared.join("1.0.0").exists());
        assert!(!shared.join("downloads").exists());
        assert_eq!(installed_version(&shared), None);
        // Chưa cài: không lỗi
        assert!(remove_client_files(&base.join("trong")).is_ok());
        // installed.json hỏng: báo lỗi, không xóa gì
        let broken = base.join("broken");
        fake_install(&broken);
        fs::write(broken.join(MANIFEST), br#"{"version":"1.0.0","exe":"A\B"}"#).unwrap();
        assert!(remove_client_files(&broken).is_err());
        assert!(broken.join(MANIFEST).is_file());
        assert!(broken
            .join("1.0.0")
            .join("AGVS-Simulator")
            .join("AGVS.exe")
            .is_file());
        let _ = fs::remove_dir_all(base);
    }

    #[test]
    fn them_thu_muc_con_khi_thu_muc_co_du_lieu_khac() {
        let base = std::env::temp_dir().join(format!("agvs-dir-test-{}", std::process::id()));
        let busy = base.join("busy");
        let empty = base.join("empty");
        fs::create_dir_all(&busy).unwrap();
        fs::create_dir_all(&empty).unwrap();
        fs::write(busy.join("other.txt"), b"x").unwrap();
        assert_eq!(resolve_target(&busy), busy.join(SUBFOLDER));
        assert_eq!(resolve_target(&empty), empty);
        assert_eq!(resolve_target(&busy.join(SUBFOLDER)), busy.join(SUBFOLDER));
        let _ = fs::remove_dir_all(base);
    }
}
