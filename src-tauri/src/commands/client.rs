//! Simulation Client trên máy: bản đã cài, tải + SHA-256 + cài bản mới, mở Unity bằng vé, đọc trạng thái.
//!
//! Thư mục: `%LOCALAPPDATA%\AGVS\Client\<version>\` (mỗi bản một thư mục), `installed.json` ghi bản đang dùng.
//! Unity ghi `%LOCALAPPDATA%\AGVS\client-status.json` (không chứa token) để Launcher hiện trạng thái (BR-42).

use std::{
    fs, io,
    path::{Path, PathBuf},
    sync::atomic::{AtomicBool, AtomicU32, Ordering},
    time::{Duration, Instant},
};

use futures_util::StreamExt;
use reqwest::{Client, Url};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use tauri::{AppHandle, Emitter, State};
use tokio::{io::AsyncWriteExt, sync::Mutex};

use super::{auth::AuthError, auth::AuthState, simulator};

const EXE_NAME: &str = "AGVS.exe";
const MANIFEST: &str = "installed.json";
const STATUS_FILE: &str = "client-status.json";
const PROGRESS_EVENT: &str = "client-install-progress";
const PROGRESS_EVERY: Duration = Duration::from_millis(200);

fn agvs_dir() -> io::Result<PathBuf> {
    std::env::var_os("LOCALAPPDATA")
        .map(|dir| PathBuf::from(dir).join("AGVS"))
        .ok_or_else(|| io::Error::new(io::ErrorKind::NotFound, "LOCALAPPDATA"))
}

fn client_dir() -> io::Result<PathBuf> {
    Ok(agvs_dir()?.join("Client"))
}

fn io_error(code: &'static str, message: &'static str) -> impl FnOnce(io::Error) -> AuthError {
    move |_| AuthError::new(code, message)
}

#[derive(Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InstalledClient {
    version: String,
    /// Đường dẫn AGVS.exe tương đối với thư mục bản cài.
    exe: String,
    sha256: String,
}

fn read_manifest() -> Option<(InstalledClient, PathBuf)> {
    let root = client_dir().ok()?;
    let manifest: InstalledClient =
        serde_json::from_str(&fs::read_to_string(root.join(MANIFEST)).ok()?).ok()?;
    let exe = root.join(&manifest.version).join(&manifest.exe);
    exe.is_file().then_some((manifest, exe))
}

/// Cài đặt và mở client dùng chung khóa để không thay bản cài trong lúc mở Unity.
#[derive(Default)]
pub struct ClientState {
    operation: Mutex<()>,
    cancel: AtomicBool,
    hide_on_ready: AtomicU32,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallRequest {
    version: String,
    download_url: String,
    sha256: String,
    size_bytes: u64,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct Progress {
    stage: &'static str,
    downloaded: u64,
    total: u64,
    bytes_per_second: u64,
}

/// Bản đang cài trên máy (null nếu chưa cài hoặc thiếu AGVS.exe).
#[tauri::command]
pub fn client_installed() -> Option<InstalledClient> {
    read_manifest().map(|(manifest, _)| manifest)
}

fn check_download_url(raw: &str) -> Result<Url, AuthError> {
    let url = Url::parse(raw)
        .map_err(|_| AuthError::new("CLIENT_URL_INVALID", "Đường dẫn tải không hợp lệ."))?;
    // Bản phát hành chỉ tải qua HTTPS; bản debug cho phép máy chủ thử trên chính máy này.
    let loopback = matches!(url.host_str(), Some("localhost" | "127.0.0.1" | "[::1]"));
    if url.scheme() == "https" || (cfg!(debug_assertions) && url.scheme() == "http" && loopback) {
        Ok(url)
    } else {
        Err(AuthError::new(
            "CLIENT_URL_INVALID",
            "Gói cập nhật phải tải qua HTTPS.",
        ))
    }
}

/// Phiên bản dùng làm tên thư mục: chỉ chữ, số, dấu chấm, gạch ngang (chặn "..\").
fn check_version(version: &str) -> Result<(), AuthError> {
    let ok = !version.is_empty()
        && version.len() <= 32
        && version
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '-')
        && !version.starts_with('.');
    ok.then_some(())
        .ok_or_else(|| AuthError::new("CLIENT_VERSION_INVALID", "Số phiên bản không hợp lệ."))
}

/// Tải gói → đối chiếu SHA-256 → giải nén → đổi bản đang dùng. Gửi tiến độ qua sự kiện `client-install-progress`.
#[tauri::command]
pub async fn client_install(
    app: AppHandle,
    state: State<'_, ClientState>,
    request: InstallRequest,
) -> Result<InstalledClient, AuthError> {
    let _guard = state
        .operation
        .try_lock()
        .map_err(|_| AuthError::new("CLIENT_INSTALL_BUSY", "Đang cập nhật bản mô phỏng."))?;
    state.cancel.store(false, Ordering::SeqCst);
    check_version(&request.version)?;
    let url = check_download_url(&request.download_url)?;
    let expected = request.sha256.trim().to_ascii_lowercase();
    if expected.len() != 64 || !expected.chars().all(|c| c.is_ascii_hexdigit()) {
        return Err(AuthError::new(
            "CLIENT_SHA_INVALID",
            "Mã SHA-256 của bản phát hành không hợp lệ.",
        ));
    }
    // Không thay file khi Unity đang chạy
    if !running_processes()?.is_empty() {
        return Err(AuthError::new(
            "SIMULATOR_RUNNING",
            "Đóng mô phỏng trước khi cập nhật.",
        ));
    }

    let root = client_dir().map_err(io_error(
        "CLIENT_IO",
        "Không tìm thấy thư mục dữ liệu của Windows.",
    ))?;
    let downloads = root.join("downloads");
    tokio::fs::create_dir_all(&downloads)
        .await
        .map_err(io_error("CLIENT_IO", "Không tạo được thư mục tải về."))?;
    let part = downloads.join(format!("{}.zip.part", request.version));

    let result = download(&app, &state, url, &part, request.size_bytes).await;
    let digest = match result {
        Ok(digest) => digest,
        Err(error) => {
            let _ = tokio::fs::remove_file(&part).await;
            return Err(error);
        }
    };

    let _ = app.emit(
        PROGRESS_EVENT,
        Progress {
            stage: "verifying",
            downloaded: request.size_bytes,
            total: request.size_bytes,
            bytes_per_second: 0,
        },
    );
    if digest != expected {
        let _ = tokio::fs::remove_file(&part).await;
        return Err(AuthError::new(
            "CLIENT_CHECKSUM_MISMATCH",
            "Mã SHA-256 không khớp. Gói đã bị loại bỏ.",
        ));
    }

    let _ = app.emit(
        PROGRESS_EVENT,
        Progress {
            stage: "installing",
            downloaded: request.size_bytes,
            total: request.size_bytes,
            bytes_per_second: 0,
        },
    );
    let version = request.version.clone();
    let installed = tauri::async_runtime::spawn_blocking(move || {
        install_zip(&root, &part, &version, &expected)
    })
    .await
    .map_err(|_| AuthError::new("CLIENT_INSTALL_FAILED", "Cài đặt bị gián đoạn."))??;
    Ok(installed)
}

/// Hủy lượt tải đang chạy (file dở dang bị xóa).
#[tauri::command]
pub fn client_cancel_install(state: State<'_, ClientState>) {
    state.cancel.store(true, Ordering::SeqCst);
}

async fn download(
    app: &AppHandle,
    state: &ClientState,
    url: Url,
    part: &Path,
    expected_size: u64,
) -> Result<String, AuthError> {
    let http = Client::builder()
        .connect_timeout(Duration::from_secs(10))
        .read_timeout(Duration::from_secs(30))
        .build()
        .map_err(|_| {
            AuthError::new("CLIENT_DOWNLOAD_FAILED", "Không khởi tạo được kết nối tải.")
        })?;
    let offline = |_| {
        AuthError::new(
            "CLIENT_DOWNLOAD_FAILED",
            "Tải xuống bị gián đoạn. Hãy thử lại.",
        )
    };
    let response = http.get(url).send().await.map_err(offline)?;
    if !response.status().is_success() {
        return Err(AuthError::new(
            "CLIENT_DOWNLOAD_FAILED",
            "Máy chủ không trả gói cập nhật.",
        ));
    }
    let total = response.content_length().unwrap_or(expected_size).max(1);
    let mut file = tokio::fs::File::create(part)
        .await
        .map_err(io_error("CLIENT_IO", "Không ghi được gói tải về."))?;
    let mut hasher = Sha256::new();
    let mut downloaded = 0u64;
    let started = Instant::now();
    let mut last = Instant::now() - PROGRESS_EVERY;
    let mut stream = response.bytes_stream();
    while let Some(chunk) = stream.next().await {
        if state.cancel.load(Ordering::SeqCst) {
            return Err(AuthError::new("CLIENT_DOWNLOAD_CANCELLED", "Đã hủy tải."));
        }
        let chunk = chunk.map_err(offline)?;
        hasher.update(&chunk);
        file.write_all(&chunk).await.map_err(io_error(
            "CLIENT_IO",
            "Không ghi được gói tải về (ổ đĩa đầy?).",
        ))?;
        downloaded += chunk.len() as u64;
        if last.elapsed() >= PROGRESS_EVERY {
            last = Instant::now();
            let secs = started.elapsed().as_secs_f64().max(0.001);
            let _ = app.emit(
                PROGRESS_EVENT,
                Progress {
                    stage: "downloading",
                    downloaded,
                    total,
                    bytes_per_second: (downloaded as f64 / secs) as u64,
                },
            );
        }
    }
    file.flush()
        .await
        .map_err(io_error("CLIENT_IO", "Không ghi được gói tải về."))?;
    if expected_size > 0 && downloaded != expected_size {
        return Err(AuthError::new(
            "CLIENT_DOWNLOAD_FAILED",
            "Gói tải về thiếu dữ liệu. Hãy thử lại.",
        ));
    }
    Ok(hex::encode(hasher.finalize()))
}

/// Giải nén vào thư mục tạm rồi đổi tên — lỗi giữa chừng không làm hỏng bản đang dùng.
fn install_zip(
    root: &Path,
    part: &Path,
    version: &str,
    sha256: &str,
) -> Result<InstalledClient, AuthError> {
    let fail = |message: &str| AuthError::new("CLIENT_INSTALL_FAILED", message);
    let staging = root.join(format!("{version}.staging"));
    let _ = fs::remove_dir_all(&staging);
    fs::create_dir_all(&staging).map_err(|_| fail("Không tạo được thư mục cài đặt."))?;

    let file = fs::File::open(part).map_err(|_| fail("Không mở được gói tải về."))?;
    let mut archive =
        zip::ZipArchive::new(file).map_err(|_| fail("Gói tải về không phải file zip hợp lệ."))?;
    for i in 0..archive.len() {
        let mut entry = archive.by_index(i).map_err(|_| fail("Gói zip bị hỏng."))?;
        // enclosed_name chặn đường dẫn thoát ra ngoài thư mục cài (zip slip)
        let Some(relative) = entry.enclosed_name() else {
            continue;
        };
        let target = staging.join(relative);
        if entry.is_dir() {
            fs::create_dir_all(&target).map_err(|_| fail("Không giải nén được gói."))?;
            continue;
        }
        if let Some(parent) = target.parent() {
            fs::create_dir_all(parent).map_err(|_| fail("Không giải nén được gói."))?;
        }
        let mut out = fs::File::create(&target).map_err(|_| fail("Không giải nén được gói."))?;
        io::copy(&mut entry, &mut out)
            .map_err(|_| fail("Không giải nén được gói (ổ đĩa đầy?)."))?;
    }

    let exe = find_exe(&staging).ok_or_else(|| fail("Gói không có AGVS.exe."))?;
    let exe_relative = exe
        .strip_prefix(&staging)
        .map_err(|_| fail("Gói không có AGVS.exe."))?
        .to_string_lossy()
        .into_owned();

    let final_dir = root.join(version);
    let _ = fs::remove_dir_all(&final_dir);
    fs::rename(&staging, &final_dir).map_err(|_| fail("Không hoàn tất được cài đặt."))?;
    let manifest = InstalledClient {
        version: version.to_owned(),
        exe: exe_relative,
        sha256: sha256.to_owned(),
    };
    let json = serde_json::to_string_pretty(&manifest)
        .map_err(|_| fail("Không ghi được thông tin bản cài."))?;
    let temp = root.join(format!("{MANIFEST}.tmp"));
    fs::write(&temp, json).map_err(|_| fail("Không ghi được thông tin bản cài."))?;
    fs::rename(&temp, root.join(MANIFEST))
        .map_err(|_| fail("Không ghi được thông tin bản cài."))?;

    // Dọn gói và các bản cũ (bỏ qua lỗi: bản cũ có thể đang bị khóa)
    let _ = fs::remove_file(part);
    if let Ok(entries) = fs::read_dir(root) {
        for entry in entries.flatten() {
            let path = entry.path();
            let name = entry.file_name();
            if path.is_dir() && name != version && name != "downloads" {
                let _ = fs::remove_dir_all(path);
            }
        }
    }
    Ok(manifest)
}

/// AGVS.exe nằm ở gốc gói hoặc trong một thư mục con (zip build Unity hay bọc thêm một cấp).
fn find_exe(dir: &Path) -> Option<PathBuf> {
    let direct = dir.join(EXE_NAME);
    if direct.is_file() {
        return Some(direct);
    }
    fs::read_dir(dir)
        .ok()?
        .flatten()
        .map(|e| e.path())
        .filter(|p| p.is_dir())
        .find_map(|sub| {
            let exe = sub.join(EXE_NAME);
            exe.is_file().then_some(exe)
        })
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LaunchRequest {
    exercise_id: Option<String>,
}

/// Xin vé dùng một lần rồi chạy `AGVS.exe --launch-ticket=<vé> --api=<url> [--exercise] --lang=vi` (SRS 3.8.2).
/// Không truyền access token qua dòng lệnh. Mỗi Launcher chỉ một Unity (BR-03).
#[tauri::command]
pub async fn client_launch(
    app: AppHandle,
    auth: State<'_, AuthState>,
    state: State<'_, ClientState>,
    request: LaunchRequest,
) -> Result<u32, AuthError> {
    let _guard = state.operation.try_lock().map_err(|_| {
        AuthError::new(
            "CLIENT_BUSY",
            "Đợi thao tác mở hoặc cập nhật mô phỏng hoàn tất.",
        )
    })?;
    if let Some(pid) = focus_in_window(&app).await? {
        return Ok(pid);
    }
    let (_, exe) = read_manifest()
        .ok_or_else(|| AuthError::new("CLIENT_NOT_INSTALLED", "Chưa cài bản mô phỏng."))?;
    let ticket = auth.launch_ticket().await?;
    // Một Launcher khác có thể đã mở Unity trong lúc chờ máy chủ cấp vé.
    if let Some(pid) = focus_in_window(&app).await? {
        return Ok(pid);
    }
    // Xóa trạng thái của lần chạy trước để không đọc nhầm CLOSED cũ
    if let Ok(dir) = agvs_dir() {
        let _ = fs::remove_file(dir.join(STATUS_FILE));
    }
    let mut command = std::process::Command::new(&exe);
    if let Some(dir) = exe.parent() {
        command.current_dir(dir);
    }
    command
        .arg(format!("--launch-ticket={ticket}"))
        .arg(format!("--api={}", auth.api_base()))
        .arg("--lang=vi");
    if let Some(id) = request
        .exercise_id
        .filter(|id| id.chars().all(|c| c.is_ascii_hexdigit() || c == '-'))
    {
        command.arg(format!("--exercise={id}"));
    }
    let child = command.spawn().map_err(|_| {
        AuthError::new(
            "CLIENT_LAUNCH_FAILED",
            "Không mở được bản mô phỏng. Hãy cài lại.",
        )
    })?;
    let pid = child.id();
    state.hide_on_ready.store(pid, Ordering::SeqCst);
    Ok(pid)
}

fn running_processes() -> Result<Vec<u32>, AuthError> {
    simulator::running_processes().map_err(io_error(
        "CLIENT_PROCESS_LOOKUP_FAILED",
        "Không kiểm tra được tiến trình mô phỏng. Hãy thử lại.",
    ))
}

pub fn focus_running() -> Result<Option<u32>, AuthError> {
    let processes = running_processes()?;
    let Some(&pid) = processes.first() else {
        return Ok(None);
    };
    match simulator::focus(&processes) {
        Some(true) => Ok(Some(pid)),
        Some(false) => Err(AuthError::new(
            "CLIENT_FOCUS_FAILED",
            "Hãy chọn cửa sổ mô phỏng đang nhấp nháy trên thanh tác vụ.",
        )),
        None => Err(AuthError::new(
            "CLIENT_WINDOW_NOT_READY",
            "Mô phỏng chưa hiện cửa sổ. Hãy thử lại sau giây lát.",
        )),
    }
}

async fn focus_in_window(app: &AppHandle) -> Result<Option<u32>, AuthError> {
    let focus_error =
        || AuthError::new("CLIENT_FOCUS_FAILED", "Không mở lại được cửa sổ mô phỏng.");
    let (send, receive) = tokio::sync::oneshot::channel();
    // Thao tác cửa sổ trên luồng giao diện của Launcher để Windows nhận đúng quyền foreground.
    app.run_on_main_thread(move || {
        let _ = send.send(focus_running());
    })
    .map_err(|_| focus_error())?;
    receive.await.map_err(|_| focus_error())?
}

/// Nút mở lại chỉ đưa cửa sổ đang chạy lên trước. Nếu Unity vừa đóng thì chờ trạng thái mới.
#[tauri::command]
pub async fn client_focus(app: AppHandle) -> Result<(), AuthError> {
    focus_in_window(&app).await.map(|_| ())
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ClientStatus {
    state: String,
    screen: Option<String>,
    activity: Option<String>,
    exercise_name: Option<String>,
    stage_name: Option<String>,
    #[serde(default)]
    offline: bool,
    message_code: Option<String>,
    process_id: u32,
}

impl ClientStatus {
    fn description(&self) -> Option<String> {
        let activity = match self.activity.as_deref().filter(|text| !text.is_empty()) {
            Some("EXPLORE") => Some("Khám phá"),
            Some("LEARN") => Some("Học"),
            Some("PRACTICE") => Some("Luyện tập"),
            Some("ASSIGNED") => Some("Bài được giao"),
            Some("DEMO") => Some("Trình diễn"),
            Some("TEST_RUN") => Some("Chạy thử"),
            other => other,
        };
        let exercise = self
            .exercise_name
            .as_deref()
            .filter(|text| !text.is_empty());
        let stage = self.stage_name.as_deref().filter(|text| !text.is_empty());
        let details = [exercise, stage]
            .into_iter()
            .flatten()
            .collect::<Vec<_>>()
            .join(" — ");
        let mut text = [
            activity,
            Some(details.as_str()).filter(|text| !text.is_empty()),
        ]
        .into_iter()
        .flatten()
        .collect::<Vec<_>>()
        .join(" · ");
        if text.is_empty() && self.screen.as_deref() == Some("MAIN_MENU") {
            text = "Đang ở menu chính".to_owned();
        }
        if text.is_empty() {
            return None;
        }
        if self.offline {
            text.push_str(" (ngoại tuyến)");
        }
        Some(text)
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ClientStatusView {
    pub running: bool,
    pub description: Option<String>,
    status: Option<ClientStatus>,
}

/// Unity còn chạy không + trạng thái nó ghi gần nhất. UI hỏi mỗi vài giây.
#[tauri::command]
pub fn client_status() -> ClientStatusView {
    let processes = simulator::running_processes().unwrap_or_default();
    let running = !processes.is_empty();
    let status = agvs_dir()
        .ok()
        .and_then(|dir| fs::read_to_string(dir.join(STATUS_FILE)).ok())
        .and_then(|text| serde_json::from_str::<ClientStatus>(&text).ok())
        .filter(|status| {
            if running {
                processes.contains(&status.process_id) && status.state != "CLOSED"
            } else {
                status.state == "FAILED"
            }
        });
    let description = status.as_ref().and_then(ClientStatus::description);
    ClientStatusView {
        running,
        status,
        description,
    }
}

impl ClientState {
    /// Chỉ thu xuống khay khi client vừa mở từ chính Launcher này đã sẵn sàng.
    pub fn take_ready_launch(&self, view: &ClientStatusView) -> bool {
        let Some(status) = view.status.as_ref().filter(|s| s.state == "RUNNING") else {
            return false;
        };
        view.running
            && status.process_id != 0
            && self
                .hide_on_ready
                .compare_exchange(status.process_id, 0, Ordering::SeqCst, Ordering::SeqCst)
                .is_ok()
    }
}

/// Unity có đang chạy không (dùng cho nút X và khay).
pub fn is_running() -> bool {
    !simulator::running_processes()
        .unwrap_or_default()
        .is_empty()
}

/// Đóng Unity lịch sự (WM_CLOSE) để Unity kịp lưu phiên ABORTED, đợi tối đa 10 giây.
pub async fn close_running() -> bool {
    match simulator::running_processes() {
        Ok(processes) => simulator::close(&processes).await.is_ok(),
        Err(_) => false,
    }
}
