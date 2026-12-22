//! Mở Launcher từ Web Portal (LCH-07): nút "Chạy thử trong mô phỏng" ở W-08 mở
//! `agvs-launcher://test-run?exercise=<id phiên bản bài>&user=<id tài khoản đang mở Portal>`. Bộ cài NSIS đăng ký scheme này với Windows
//! (`plugins.deep-link` trong tauri.conf.json); bản dev tự đăng ký lúc chạy.
//!
//! Launcher đang mở → plugin single-instance chuyển đường dẫn sang tiến trình đang chạy, không mở cửa sổ thứ hai.
//! Launcher chưa mở → đường dẫn đến lúc khởi động, khi giao diện chưa kịp nghe sự kiện: giữ lại trong
//! `PendingTestRun` để UI lấy bằng `deep_link_take` khi dựng xong.

use std::sync::Mutex;

use tauri::{AppHandle, Emitter, Manager, Url};

pub const SCHEME: &str = "agvs-launcher";
/// UI nghe để hiện hướng dẫn chạy thử (payload: id phiên bản bài hoặc null).
pub const TEST_RUN_REQUESTED: &str = "test-run-requested";

#[derive(Default)]
pub struct PendingTestRun(Mutex<Option<TestRunRequest>>);

#[derive(Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TestRunRequest {
    exercise_id: Option<String>,
    /// Tài khoản đang đăng nhập Portal — UI so với tài khoản Launcher, khác thì hỏi đăng xuất.
    user_id: Option<String>,
}

/// Chỉ nhận id dạng uuid (chữ hex và dấu -), như `client_launch` — đường dẫn đến từ ngoài app.
fn id_param(url: &Url, name: &str) -> Option<String> {
    url.query_pairs()
        .find(|(key, _)| key == name)
        .map(|(_, value)| value.into_owned())
        .filter(|id| !id.is_empty() && id.len() <= 64 && id.chars().all(|c| c.is_ascii_hexdigit() || c == '-'))
}

pub fn handle_urls(app: &AppHandle, urls: impl IntoIterator<Item = Url>) {
    for url in urls {
        if url.scheme() != SCHEME {
            continue;
        }
        crate::show_main(app);
        if url.host_str() == Some("test-run") {
            let request = TestRunRequest {
                exercise_id: id_param(&url, "exercise"),
                user_id: id_param(&url, "user"),
            };
            if let Ok(mut pending) = app.state::<PendingTestRun>().0.lock() {
                *pending = Some(request.clone());
            }
            let _ = app.emit(TEST_RUN_REQUESTED, request);
        }
    }
}

/// UI gọi khi dựng xong (và khi nhận sự kiện) để lấy rồi xóa yêu cầu chạy thử đang chờ.
#[tauri::command]
pub fn deep_link_take(pending: tauri::State<'_, PendingTestRun>) -> Option<TestRunRequest> {
    pending.0.lock().ok().and_then(|mut p| p.take())
}
