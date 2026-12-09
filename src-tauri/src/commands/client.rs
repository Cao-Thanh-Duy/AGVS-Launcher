//! Simulation Client trên máy: bản đã cài, tải + SHA-256 + cài bản mới, mở Unity bằng vé, đọc trạng thái.
//!
//! Thư mục: `<thư mục cài>\<version>\` (mỗi bản một thư mục), `installed.json` ghi bản đang dùng. Thư mục cài mặc định
//! `%LOCALAPPDATA%\AGVS\Client`, đổi được ở Cài đặt (`install_dir.rs`, LCH-04).
//! Unity ghi `%LOCALAPPDATA%\AGVS\client-status.json` (không chứa token) để Launcher hiện trạng thái (BR-42).

use std::{
    fs, io,
    path::{Path, PathBuf},
    sync::atomic::{AtomicBool, Ordering},
    time::{Duration, Instant},
};

use futures_util::StreamExt;
use reqwest::{Client, Url};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use tauri::{AppHandle, Emitter, State};
use tokio::{io::AsyncWriteExt, sync::Mutex};

use super::{
    auth::AuthError,
    auth::AuthState,
    install_dir::{agvs_dir, client_dir, free_space},
    simulator,
};

const EXE_NAME: &str = "AGVS.exe";
const MANIFEST: &str = "installed.json";
const STATUS_FILE: &str = "client-status.json";
const PROGRESS_EVENT: &str = "client-install-progress";
const PROGRESS_EVERY: Duration = Duration::from_millis(200);
/// Số lần tự tải tiếp khi đứt mạng trong một lượt bấm (lần sau bấm Thử lại vẫn tải nốt từ file dở).
const DOWNLOAD_ATTEMPTS: u32 = 4;
/// Chỗ trống dự phòng ngoài gói + phần giải nén (manifest, thư mục tạm).
const DISK_MARGIN: u64 = 200 * 1024 * 1024;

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
    complete_install(&exe).then_some((manifest, exe))
}

/// Duy 09/12: bản cài thiếu file (xoá dở, tải dở chép tay) từng được coi là đã cài nên không tải lại được, mở thì lỗi.
/// Đủ = có AGVS.exe, thư mục `AGVS_Data` và `UnityPlayer.dll` cạnh exe; thiếu thì coi như chưa cài để Launcher cho tải lại.
fn complete_install(exe: &Path) -> bool {
    let Some(dir) = exe.parent() else {
        return false;
    };
    let stem = exe.file_stem().map(|s| s.to_string_lossy().into_owned()).unwrap_or_default();
    exe.is_file() && dir.join(format!("{stem}_Data")).is_dir() && dir.join("UnityPlayer.dll").is_file()
}

/// Trạng thái tải đang chạy — chỉ một lượt cài mỗi lúc, hủy được giữa chừng.
#[derive(Default)]
pub struct ClientState {
    /// Giữ khóa trong lúc tải / cài; đổi thư mục cài (install_dir.rs) cũng lấy khóa này để không chạy chồng.
    pub(super) installing: Mutex<()>,
    cancel: AtomicBool,
    /// Lượt cài đang chạy (bản, giai đoạn, tiến độ) — giao diện dựng lại giữa chừng (đổi trang, mở lại từ khay) đọc để nối
    /// tiếp thay vì tưởng chưa tải rồi bấm Tải lại vướng khóa (Duy 09/12: "tải dừng giữa chừng là hư luôn").
    active: std::sync::Mutex<Option<InstallStatus>>,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallStatus {
    version: String,
    stage: &'static str,
    downloaded: u64,
    total: u64,
    bytes_per_second: u64,
}

impl ClientState {
    fn set_active(&self, status: Option<InstallStatus>) {
        if let Ok(mut active) = self.active.lock() {
            *active = status;
        }
    }

    /// Gửi tiến độ cho giao diện và ghi lại cho `client_install_status`.
    fn report(&self, app: &AppHandle, progress: Progress) {
        if let Ok(mut active) = self.active.lock() {
            if let Some(status) = active.as_mut() {
                status.stage = progress.stage;
                status.downloaded = progress.downloaded;
                status.total = progress.total;
                status.bytes_per_second = progress.bytes_per_second;
            }
        }
        let _ = app.emit(PROGRESS_EVENT, progress);
    }
}

/// Xoá lượt cài đang chạy khỏi trạng thái khi `client_install` kết thúc (xong, lỗi hay hủy).
struct ActiveGuard<'a>(&'a ClientState);

impl Drop for ActiveGuard<'_> {
    fn drop(&mut self) {
        self.0.set_active(None);
    }
}

/// Lượt cài đang chạy (null nếu không có) — giao diện mở lại giữa chừng thì hiện tiếp tiến độ và nút Hủy.
#[tauri::command]
pub fn client_install_status(state: State<'_, ClientState>) -> Option<InstallStatus> {
    state.active.lock().ok().and_then(|a| a.clone())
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
        .installing
        .try_lock()
        .map_err(|_| AuthError::new("CLIENT_INSTALL_BUSY", "Đang cập nhật bản mô phỏng."))?;
    state.cancel.store(false, Ordering::SeqCst);
    check_version(&request.version)?;
    state.set_active(Some(InstallStatus {
        version: request.version.clone(),
        stage: "downloading",
        downloaded: 0,
        total: request.size_bytes,
        bytes_per_second: 0,
    }));
    let _active = ActiveGuard(state.inner());
    let url = check_download_url(&request.download_url)?;
    let expected = request.sha256.trim().to_ascii_lowercase();
    if expected.len() != 64 || !expected.chars().all(|c| c.is_ascii_hexdigit()) {
        return Err(AuthError::new(
            "CLIENT_SHA_INVALID",
            "Mã SHA-256 của bản phát hành không hợp lệ.",
        ));
    }
    // Không thay file khi Unity đang chạy
    if !simulator::running_processes()
        .unwrap_or_default()
        .is_empty()
    {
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
    // Tên file dở gắn với cả mã SHA: cùng số phiên bản mà gói khác (đăng lại) thì không nối nhầm vào phần cũ
    let part = downloads.join(format!("{}-{}.zip.part", request.version, &expected[..12]));
    remove_stale_parts(&downloads, &part);

    // MSG-22: kiểm chỗ trống trước khi tải — phần còn phải tải + chỗ giải nén (ít nhất bằng cỡ gói) + dự phòng
    let have = tokio::fs::metadata(&part)
        .await
        .map(|m| m.len())
        .unwrap_or(0);
    let remaining = request.size_bytes.saturating_sub(have);
    ensure_free_space(&root, remaining + request.size_bytes + DISK_MARGIN)?;

    // Đứt mạng thì tự tải tiếp từ chỗ dừng (Range) vài lần; vẫn lỗi thì giữ phần đã tải để lần bấm Thử lại tải nốt (MSG-05)
    let mut attempt = 0;
    let digest = loop {
        match download(&app, &state, url.clone(), &part, request.size_bytes).await {
            Ok(digest) => break digest,
            Err(DownloadError::Network(error)) => {
                attempt += 1;
                if attempt >= DOWNLOAD_ATTEMPTS {
                    return Err(error);
                }
                tokio::time::sleep(Duration::from_secs(2 * u64::from(attempt))).await;
                if state.cancel.load(Ordering::SeqCst) {
                    let _ = tokio::fs::remove_file(&part).await;
                    return Err(AuthError::new("CLIENT_DOWNLOAD_CANCELLED", "Đã hủy tải."));
                }
            }
            Err(DownloadError::Fatal(error)) => {
                let _ = tokio::fs::remove_file(&part).await;
                return Err(error);
            }
            Err(DownloadError::Keep(error)) => return Err(error),
        }
    };

    state.report(
        &app,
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

    state.report(
        &app,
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
    crate::notify_if_away(
        &app,
        "AGVS · Đã cài xong bản mô phỏng",
        &format!(
            "Bản {} đã sẵn sàng. Mở Launcher và bấm Vào mô phỏng.",
            request.version
        ),
    );
    Ok(installed)
}

/// Hủy lượt tải đang chạy (người dùng hủy thì xóa file dở; đứt mạng thì giữ để tải tiếp).
#[tauri::command]
pub fn client_cancel_install(state: State<'_, ClientState>) {
    state.cancel.store(true, Ordering::SeqCst);
}

/// Xóa các file tải dở khác (bản cũ, gói đã đăng lại) để không chiếm ổ đĩa.
fn remove_stale_parts(downloads: &Path, keep: &Path) {
    if let Ok(entries) = fs::read_dir(downloads) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path != keep && path.extension().is_some_and(|ext| ext == "part") {
                let _ = fs::remove_file(path);
            }
        }
    }
}

fn gigabytes(bytes: u64) -> String {
    format!("{:.1}", bytes as f64 / 1_073_741_824.0).replace('.', ",")
}

/// MSG-22: báo trước khi tải / giải nén nếu ổ chứa thư mục cài không đủ chỗ (đo không được thì cho chạy tiếp).
fn ensure_free_space(dir: &Path, needed: u64) -> Result<(), AuthError> {
    match free_space(dir) {
        Some(free) if free < needed => Err(AuthError::new(
            "CLIENT_DISK_FULL",
            &format!(
                "Ổ đĩa không đủ chỗ: cần khoảng {} GB, còn {} GB. Giải phóng ổ đĩa hoặc đổi thư mục cài ở Cài đặt rồi thử lại. (MSG-22)",
                gigabytes(needed),
                gigabytes(free)
            ),
        )),
        _ => Ok(()),
    }
}

enum DownloadError {
    /// Mạng chập chờn: giữ phần đã tải, thử tải tiếp.
    Network(AuthError),
    /// Không tải tiếp được (hủy, gói sai cỡ, máy chủ từ chối): xóa phần đã tải.
    Fatal(AuthError),
    /// Lỗi ghi đĩa: giữ phần đã tải (giải phóng ổ rồi Thử lại sẽ tải nốt), không tự thử lại.
    Keep(AuthError),
}

/// Đọc lại phần đã tải để tiếp tục tính SHA-256 từ đầu gói.
async fn hash_existing(part: &Path, hasher: &mut Sha256) -> io::Result<u64> {
    use tokio::io::AsyncReadExt;
    let mut file = tokio::fs::File::open(part).await?;
    let mut buffer = vec![0u8; 1 << 20];
    let mut total = 0u64;
    loop {
        let read = file.read(&mut buffer).await?;
        if read == 0 {
            return Ok(total);
        }
        hasher.update(&buffer[..read]);
        total += read as u64;
    }
}

fn interrupted() -> DownloadError {
    DownloadError::Network(AuthError::new(
        "CLIENT_DOWNLOAD_FAILED",
        "Tải xuống bị gián đoạn. Bấm Thử lại để tải tiếp từ chỗ dừng. (MSG-05)",
    ))
}

fn disk_error(_: io::Error) -> DownloadError {
    DownloadError::Keep(AuthError::new(
        "CLIENT_IO",
        "Không ghi được gói tải về (ổ đĩa đầy?). Giải phóng ổ đĩa rồi bấm Thử lại. (MSG-22)",
    ))
}

fn fatal(message: &str) -> DownloadError {
    DownloadError::Fatal(AuthError::new("CLIENT_DOWNLOAD_FAILED", message))
}

/// Tải gói vào `part`, tải tiếp bằng Range nếu đã có phần trước đó (Backend `/downloads` hỗ trợ 206).
async fn download(
    app: &AppHandle,
    state: &ClientState,
    url: Url,
    part: &Path,
    expected_size: u64,
) -> Result<String, DownloadError> {
    let http = Client::builder()
        .connect_timeout(Duration::from_secs(10))
        .read_timeout(Duration::from_secs(30))
        .build()
        .map_err(|_| fatal("Không khởi tạo được kết nối tải."))?;

    // Phần đã tải từ lần trước: lớn hơn cỡ gói là hỏng → tải lại từ đầu
    let mut hasher = Sha256::new();
    let mut offset = tokio::fs::metadata(part)
        .await
        .map(|m| m.len())
        .unwrap_or(0);
    if expected_size > 0 && offset > expected_size {
        let _ = tokio::fs::remove_file(part).await;
        offset = 0;
    }
    if offset > 0 {
        offset = hash_existing(part, &mut hasher).await.map_err(disk_error)?;
        if expected_size > 0 && offset == expected_size {
            return Ok(hex::encode(hasher.finalize()));
        }
    }

    let mut get = http.get(url);
    if offset > 0 {
        get = get.header(reqwest::header::RANGE, format!("bytes={offset}-"));
    }
    let response = get.send().await.map_err(|_| interrupted())?;
    let status = response.status();
    if status == reqwest::StatusCode::RANGE_NOT_SATISFIABLE {
        return Err(fatal("Gói trên máy chủ đã thay đổi. Hãy thử lại."));
    }
    if status.is_server_error() {
        return Err(interrupted());
    }
    if !status.is_success() {
        return Err(fatal("Máy chủ không trả gói cập nhật."));
    }
    let resumed = offset > 0 && status == reqwest::StatusCode::PARTIAL_CONTENT;
    if !resumed {
        // Máy chủ trả cả gói (không nhận Range): bắt đầu lại từ đầu
        offset = 0;
        hasher = Sha256::new();
    }
    let total = if expected_size > 0 {
        expected_size
    } else {
        offset + response.content_length().unwrap_or(0)
    }
    .max(1);
    let mut file = tokio::fs::OpenOptions::new()
        .create(true)
        .write(true)
        .append(resumed)
        .truncate(!resumed)
        .open(part)
        .await
        .map_err(disk_error)?;
    let mut downloaded = offset;
    let started = Instant::now();
    let mut last = Instant::now() - PROGRESS_EVERY;
    let mut stream = response.bytes_stream();
    while let Some(chunk) = stream.next().await {
        if state.cancel.load(Ordering::SeqCst) {
            return Err(DownloadError::Fatal(AuthError::new(
                "CLIENT_DOWNLOAD_CANCELLED",
                "Đã hủy tải.",
            )));
        }
        let chunk = chunk.map_err(|_| interrupted())?;
        hasher.update(&chunk);
        file.write_all(&chunk).await.map_err(disk_error)?;
        downloaded += chunk.len() as u64;
        if expected_size > 0 && downloaded > expected_size {
            return Err(fatal("Gói tải về lớn hơn bản phát hành. Hãy thử lại."));
        }
        if last.elapsed() >= PROGRESS_EVERY {
            last = Instant::now();
            let secs = started.elapsed().as_secs_f64().max(0.001);
            state.report(
                app,
                Progress {
                    stage: "downloading",
                    downloaded,
                    total,
                    bytes_per_second: ((downloaded - offset) as f64 / secs) as u64,
                },
            );
        }
    }
    file.flush().await.map_err(disk_error)?;
    if expected_size > 0 && downloaded != expected_size {
        // dòng tải đóng sớm: giữ phần đã có để tải nốt
        return Err(interrupted());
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
    // thư mục tạm còn sót của lượt cài bị ngắt (tắt máy, tắt Launcher) — mọi bản, không chỉ bản này
    if let Ok(entries) = fs::read_dir(root) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_dir() && path.extension().is_some_and(|ext| ext == "staging") {
                let _ = fs::remove_dir_all(path);
            }
        }
    }
    fs::create_dir_all(&staging).map_err(|_| fail("Không tạo được thư mục cài đặt."))?;

    let file = fs::File::open(part).map_err(|_| fail("Không mở được gói tải về."))?;
    let mut archive =
        zip::ZipArchive::new(file).map_err(|_| fail("Gói tải về không phải file zip hợp lệ."))?;
    // MSG-22: đủ chỗ cho toàn bộ file giải nén (bản cũ chỉ xóa sau khi bản mới vào chỗ)
    let unpacked: u64 = (0..archive.len())
        .filter_map(|i| archive.by_index_raw(i).ok().map(|e| e.size()))
        .sum();
    ensure_free_space(root, unpacked + DISK_MARGIN / 4)?;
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
    auth: State<'_, AuthState>,
    request: LaunchRequest,
) -> Result<u32, AuthError> {
    let (_, exe) = read_manifest()
        .ok_or_else(|| AuthError::new("CLIENT_NOT_INSTALLED", "Chưa cài bản mô phỏng."))?;
    // SRS 3.8.2: mô phỏng đang chạy thì đưa cửa sổ của nó lên, không mở phiên thứ hai (BR-03).
    // Mở từ Web kèm bài nháp thì vẫn báo lỗi để hộp Chạy thử nhắc vào Bài nháp bấm Tải lại.
    let running = simulator::running_processes().unwrap_or_default();
    if let Some(&pid) = running.first() {
        simulator::focus(&running);
        if request.exercise_id.is_some() {
            return Err(AuthError::new(
                "CLIENT_ALREADY_RUNNING",
                "Mô phỏng đang chạy. Mỗi lần chỉ mở một phiên.",
            ));
        }
        return Ok(pid);
    }
    let ticket = auth.launch_ticket().await?;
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
    Ok(child.id())
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ClientStatusView {
    running: bool,
    /// Nội dung client-status.json Unity ghi (state, screen, activity, exerciseName, stageName, messageCode…).
    status: Option<serde_json::Value>,
}

/// Unity còn chạy không + trạng thái nó ghi gần nhất. UI hỏi mỗi vài giây.
#[tauri::command]
pub fn client_status() -> ClientStatusView {
    let running = !simulator::running_processes()
        .unwrap_or_default()
        .is_empty();
    let status = agvs_dir()
        .ok()
        .and_then(|dir| fs::read_to_string(dir.join(STATUS_FILE)).ok())
        .and_then(|text| serde_json::from_str(&text).ok());
    ClientStatusView { running, status }
}

/// Đưa cửa sổ mô phỏng đang chạy lên trước (nút "Mô phỏng đang chạy" ở Trang chủ). false nếu không thấy cửa sổ.
#[tauri::command]
pub fn client_focus() -> bool {
    let running = simulator::running_processes().unwrap_or_default();
    !running.is_empty() && simulator::focus(&running)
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

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_dir(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("agvs-launcher-test-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn ban_cai_thieu_file_coi_nhu_chua_cai() {
        let dir = temp_dir("complete");
        let exe = dir.join("AGVS.exe");
        fs::write(&exe, b"exe").unwrap();
        assert!(!complete_install(&exe), "chỉ có AGVS.exe");
        fs::create_dir_all(dir.join("AGVS_Data")).unwrap();
        assert!(!complete_install(&exe), "thiếu UnityPlayer.dll");
        fs::write(dir.join("UnityPlayer.dll"), b"dll").unwrap();
        assert!(complete_install(&exe), "đủ exe, AGVS_Data, UnityPlayer.dll");
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn trang_thai_luot_cai_xoa_khi_ket_thuc() {
        let state = ClientState::default();
        state.set_active(Some(InstallStatus {
            version: "1.0.23".into(),
            stage: "downloading",
            downloaded: 10,
            total: 100,
            bytes_per_second: 0,
        }));
        {
            let _guard = ActiveGuard(&state);
            assert!(state.active.lock().unwrap().is_some());
        }
        assert!(state.active.lock().unwrap().is_none(), "lượt cài kết thúc thì không còn trạng thái đang cài");
    }
}
