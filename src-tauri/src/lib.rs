//! Lõi Rust của AGVS Launcher.

mod commands;
mod deep_link;
#[cfg(debug_assertions)]
mod dev_bridge;
use std::time::Duration;

use commands::{auth, client, install_dir};
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, WindowEvent,
};

const TRAY_ID: &str = "agvs";
/// UI nghe sự kiện này để hỏi MSG-79 trước khi thoát khi mô phỏng đang chạy.
const QUIT_REQUESTED: &str = "quit-requested";
/// Nút X / Alt+F4: UI hỏi thu nhỏ xuống khay (chạy nền) hay thoát hẳn (Duy 17/11).
const CLOSE_REQUESTED: &str = "close-requested";

/// Ẩn cửa sổ, Launcher chạy nền ở khay (mở lại bằng icon khay).
#[tauri::command]
fn app_hide(app: AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.hide();
    }
}

/// Thông báo Windows khi người dùng không nhìn Launcher (ẩn ở khay, thu nhỏ hoặc đang ở cửa sổ khác) — LCH-09.
/// Đang nhìn Launcher thì giao diện đã tự báo, không bật thêm thông báo.
pub(crate) fn notify_if_away(app: &AppHandle, title: &str, body: &str) {
    use tauri_plugin_notification::NotificationExt;
    let watching = app.get_webview_window("main").is_some_and(|window| {
        window.is_visible().unwrap_or(false)
            && !window.is_minimized().unwrap_or(false)
            && window.is_focused().unwrap_or(false)
    });
    if !watching {
        let _ = app.notification().builder().title(title).body(body).show();
    }
}

/// Có bản mô phỏng mới (LCH-10): giao diện gọi khi lần kiểm tra định kỳ thấy bản phát hành khác bản trên máy.
#[tauri::command]
fn app_notify_update(app: AppHandle, version: String, mandatory: bool) {
    let body = if mandatory {
        format!("Bản {version} bắt buộc cập nhật. Mở Launcher và bấm Cập nhật trước khi vào mô phỏng.")
    } else {
        format!("Đã có bản {version}. Mở Launcher và bấm Cập nhật.")
    };
    notify_if_away(&app, "Có bản mô phỏng mới", &body);
}

/// Mô phỏng vừa đóng: báo khi Unity thoát vì lỗi (client-status.json FAILED kèm mã MSG).
fn notify_client_closed(app: &AppHandle, status: Option<&serde_json::Value>) {
    let field = |key: &str| {
        status
            .and_then(|s| s.get(key))
            .and_then(|v| v.as_str())
            .unwrap_or_default()
    };
    if field("state") != "FAILED" {
        return;
    }
    let body = match field("messageCode") {
        "MSG-21" => "Phiên đăng nhập của mô phỏng đã hết hạn. Mở lại từ Launcher.".to_owned(),
        "MSG-23" => "Mô phỏng không khởi động được. Hãy cập nhật hoặc cài lại.".to_owned(),
        "MSG-80" => "Tài khoản vừa đăng nhập ở máy khác, mô phỏng đã đóng.".to_owned(),
        "" => "Mô phỏng đã đóng do lỗi. Mở Launcher để xem chi tiết.".to_owned(),
        code => format!("Mô phỏng đã đóng do lỗi ({code}). Mở Launcher để xem chi tiết."),
    };
    notify_if_away(app, "AGVS · Mô phỏng đã đóng", &body);
}

pub(crate) fn show_main(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

/// Thoát Launcher. Mô phỏng đang chạy mà chưa xác nhận MSG-79 → trả SIMULATOR_RUNNING để UI hỏi.
/// Đã xác nhận → gửi WM_CLOSE cho Unity, đợi Unity lưu phiên ABORTED rồi mới thoát (BR-42).
#[tauri::command]
async fn app_quit(app: AppHandle, confirmed: bool) -> Result<(), auth::AuthError> {
    if client::is_running() {
        if !confirmed {
            return Err(auth::AuthError::new(
                "SIMULATOR_RUNNING",
                "Mô phỏng đang chạy.",
            ));
        }
        client::close_running().await;
    }
    app.exit(0);
    Ok(())
}

fn tooltip(running: bool, status: Option<&serde_json::Value>) -> String {
    if !running {
        return "AGVS Launcher".to_owned();
    }
    let field = |key: &str| {
        status
            .and_then(|s| s.get(key))
            .and_then(|v| v.as_str())
            .filter(|v| !v.is_empty())
            .map(str::to_owned)
    };
    match (field("exerciseName"), field("stageName")) {
        (Some(exercise), Some(stage)) => format!("AGVS · Đang tập: {exercise} — {stage}"),
        (Some(exercise), None) => format!("AGVS · Đang tập: {exercise}"),
        _ => "AGVS · Mô phỏng đang chạy".to_owned(),
    }
}

pub use commands::install_dir::remove_client_cli;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Phải đăng ký đầu tiên: mở lần hai (vd. bấm Chạy thử trên Web khi Launcher đang mở) thì đưa cửa sổ đang có lên
        // trước; tính năng deep-link chuyển đường dẫn agvs-launcher:// sang on_open_url của tiến trình đang chạy (LCH-07)
        .plugin(tauri_plugin_single_instance::init(|app, _argv, _cwd| {
            show_main(app)
        }))
        .plugin(tauri_plugin_deep_link::init())
        .manage(deep_link::PendingTestRun::default())
        .manage(auth::AuthState::new(env!("AGVS_API_URL")).expect("VITE_API_URL không hợp lệ"))
        .manage(client::ClientState::default())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            // bản dev: Unity Editor bấm Play ở Bootstrap xin vé qua Launcher đang đăng nhập (dev_bridge.rs)
            #[cfg(debug_assertions)]
            dev_bridge::start(app.handle().clone());

            // LCH-07: mở từ Web Portal. Bản cài đã đăng ký scheme qua NSIS; bản dev tự đăng ký cho người dùng hiện tại.
            {
                use tauri_plugin_deep_link::DeepLinkExt;
                #[cfg(all(debug_assertions, windows))]
                let _ = app.deep_link().register_all();
                let handle = app.handle().clone();
                app.deep_link()
                    .on_open_url(move |event| deep_link::handle_urls(&handle, event.urls()));
                if let Ok(Some(urls)) = app.deep_link().get_current() {
                    deep_link::handle_urls(app.handle(), urls);
                }
            }
            let open = MenuItem::with_id(app, "open", "Mở AGVS Launcher", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Thoát", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open, &quit])?;
            let mut tray = TrayIconBuilder::with_id(TRAY_ID)
                .tooltip("AGVS Launcher")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "open" => show_main(app),
                    "quit" => {
                        if client::is_running() {
                            show_main(app);
                            let _ = app.emit(QUIT_REQUESTED, ());
                        } else {
                            app.exit(0);
                        }
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        show_main(tray.app_handle());
                    }
                });
            if let Some(icon) = app.default_window_icon() {
                tray = tray.icon(icon.clone());
            }
            tray.build(app)?;

            // Tooltip khay theo client-status.json (bài, giai đoạn đang tập)
            let handle = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                let mut last = String::new();
                let mut was_running = false;
                loop {
                    let view = client::client_status();
                    let value = serde_json::to_value(&view).unwrap_or_default();
                    let running = value
                        .get("running")
                        .and_then(|v| v.as_bool())
                        .unwrap_or(false);
                    if was_running && !running {
                        notify_client_closed(&handle, value.get("status"));
                    }
                    was_running = running;
                    let text = tooltip(running, value.get("status"));
                    if text != last {
                        if let Some(tray) = handle.tray_by_id(TRAY_ID) {
                            let _ = tray.set_tooltip(Some(&text));
                        }
                        last = text;
                    }
                    tokio::time::sleep(Duration::from_secs(3)).await;
                }
            });
            Ok(())
        })
        .on_window_event(|window, event| {
            // BR-42: mô phỏng đang chạy thì nút X chỉ ẩn Launcher xuống khay
            // không đóng ngay: UI hỏi thu nhỏ xuống khay hay thoát hẳn (thoát khi mô phỏng chạy còn qua MSG-79)
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.emit(CLOSE_REQUESTED, ());
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::app_info,
            app_notify_update,
            auth::auth_login,
            auth::auth_restore,
            auth::auth_check,
            auth::auth_change_password,
            auth::auth_logout,
            auth::client_get,
            auth::server_health,
            client::client_installed,
            client::client_install,
            client::client_install_status,
            client::client_cancel_install,
            client::client_launch,
            client::client_status,
            client::client_focus,
            install_dir::client_install_dir,
            install_dir::client_open_install_dir,
            install_dir::client_pick_install_dir,
            install_dir::client_set_install_dir,
            install_dir::client_uninstall,
            app_quit,
            app_hide,
            deep_link::deep_link_take,
        ])
        .run(tauri::generate_context!())
        .expect("Không khởi động được AGVS Launcher");
}
