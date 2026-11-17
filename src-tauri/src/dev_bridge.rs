//! Cầu nối cho Unity Editor — CHỈ có trong bản dev (`npm run tauri:dev`, `debug_assertions`), bản phát hành không biên dịch.
//!
//! Launcher đang chạy và đã đăng nhập → Unity Editor bấm Play ở cảnh Bootstrap gọi
//! `GET http://127.0.0.1:47321/dev/launch-ticket` (header `X-AGVS-Editor: 1`) và nhận vé dùng một lần như khi Launcher mở
//! bản mô phỏng thật (SRS 3.8.2): `{"ticket": "...", "api": "..."}`. Token không rời Rust, chỉ trả vé 60 giây.
//!
//! Chỉ nghe 127.0.0.1. Bắt buộc header riêng: trang web trong trình duyệt không gửi được header lạ khi chưa qua preflight
//! CORS (cầu nối không trả lời preflight), nên không xin vé hộ được.

use std::time::Duration;

use tauri::{AppHandle, Manager};
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::{TcpListener, TcpStream};

use crate::commands::auth::AuthState;

/// Cổng cố định — Unity `GameBootstrap.LauncherBridgePort` phải trùng.
pub const PORT: u16 = 47321;
const PATH: &str = "get /dev/launch-ticket ";
const HEADER: &str = "x-agvs-editor: 1";

pub fn start(app: AppHandle) {
    tauri::async_runtime::spawn(async move {
        let listener = match TcpListener::bind(("127.0.0.1", PORT)).await {
            Ok(listener) => listener,
            Err(error) => {
                eprintln!("[dev-bridge] không mở được cổng {PORT}: {error}");
                return;
            }
        };
        loop {
            let Ok((stream, _)) = listener.accept().await else {
                continue;
            };
            let app = app.clone();
            tauri::async_runtime::spawn(async move { handle(app, stream).await });
        }
    });
}

async fn handle(app: AppHandle, mut stream: TcpStream) {
    let mut buf = vec![0u8; 4096];
    let n = match tokio::time::timeout(Duration::from_secs(2), stream.read(&mut buf)).await {
        Ok(Ok(n)) if n > 0 => n,
        _ => return,
    };
    let request = String::from_utf8_lossy(&buf[..n]).to_ascii_lowercase();
    let (status, body) = if !request.starts_with(PATH) {
        ("404 Not Found", r#"{"code":"NOT_FOUND"}"#.to_owned())
    } else if !request.lines().any(|line| line.trim() == HEADER) {
        ("403 Forbidden", r#"{"code":"FORBIDDEN"}"#.to_owned())
    } else {
        let auth = app.state::<AuthState>();
        match auth.launch_ticket().await {
            Ok(ticket) => (
                "200 OK",
                serde_json::json!({ "ticket": ticket, "api": auth.api_base() }).to_string(),
            ),
            // chưa đăng nhập / phiên hết hạn → Unity chạy chế độ dev như cũ
            Err(error) => (
                "401 Unauthorized",
                serde_json::to_string(&error).unwrap_or_else(|_| "{}".to_owned()),
            ),
        }
    };
    let response = format!(
        "HTTP/1.1 {status}\r\nContent-Type: application/json; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
        body.len()
    );
    let _ = stream.write_all(response.as_bytes()).await;
    let _ = stream.shutdown().await;
}
