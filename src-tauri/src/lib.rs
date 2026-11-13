//! Lõi Rust của AGVS Launcher.

mod commands;
use std::time::Duration;

use commands::{auth, client};
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, WebviewWindow, WindowEvent,
};

const TRAY_ID: &str = "agvs";
/// UI nghe sự kiện này để hỏi MSG-79 trước khi thoát khi mô phỏng đang chạy.
const QUIT_REQUESTED: &str = "quit-requested";

fn show_main(app: &AppHandle) {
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

#[tauri::command]
fn app_minimize(window: WebviewWindow) -> Result<(), String> {
    let result = if client::is_running() {
        window.hide()
    } else {
        window.minimize()
    };
    result.map_err(|error| error.to_string())
}

fn tooltip(view: &client::ClientStatusView) -> String {
    if view.running {
        let description = view.description.as_deref().unwrap_or("Mô phỏng đang chạy");
        // Tooltip Win32 chứa tối đa 127 đơn vị UTF-16 ngoài ký tự kết thúc.
        let text = format!("AGVS · {description}");
        let mut available: usize = 127;
        text.chars()
            .take_while(|c| {
                if let Some(remaining) = available.checked_sub(c.len_utf16()) {
                    available = remaining;
                    true
                } else {
                    false
                }
            })
            .collect()
    } else {
        "AGVS Launcher".to_owned()
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(auth::AuthState::new(env!("AGVS_API_URL")).expect("VITE_API_URL không hợp lệ"))
        .manage(client::ClientState::default())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .setup(|app| {
            let open = MenuItem::with_id(app, "open", "Mở AGVS Launcher", true, None::<&str>)?;
            let focus = MenuItem::with_id(
                app,
                "focus",
                "Mở lại cửa sổ mô phỏng",
                client::is_running(),
                None::<&str>,
            )?;
            let status = MenuItem::with_id(app, "status", "Mô phỏng chưa mở", false, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Thoát", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&status, &open, &focus, &quit])?;
            let mut tray = TrayIconBuilder::with_id(TRAY_ID)
                .tooltip("AGVS Launcher")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "open" => show_main(app),
                    "focus" => {
                        let _ = client::focus_running();
                    }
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

            // Dùng cùng trạng thái cho menu khay, tooltip và thao tác ẩn khi Unity sẵn sàng.
            let handle = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                let mut previous = None;
                loop {
                    let view = client::client_status();
                    if handle
                        .state::<client::ClientState>()
                        .take_ready_launch(&view)
                    {
                        if let Some(window) = handle.get_webview_window("main") {
                            let _ = window.hide();
                        }
                    }
                    if previous.as_ref().is_some_and(|(running, _)| *running) && !view.running {
                        if let Some(window) = handle.get_webview_window("main") {
                            if matches!(window.is_visible(), Ok(false)) {
                                show_main(&handle);
                            }
                        }
                    }
                    let current = (view.running, view.description.clone());
                    if previous.as_ref() != Some(&current) {
                        if let Some(tray) = handle.tray_by_id(TRAY_ID) {
                            let _ = tray.set_tooltip(Some(tooltip(&view)));
                        }
                        let _ = focus.set_enabled(view.running);
                        let label = if view.running {
                            view.description.as_deref().unwrap_or("Mô phỏng đang chạy")
                        } else {
                            "Mô phỏng chưa mở"
                        };
                        let _ = status.set_text(label);
                        previous = Some(current);
                    }
                    tokio::time::sleep(Duration::from_secs(1)).await;
                }
            });
            Ok(())
        })
        .on_window_event(|window, event| {
            // BR-42: mô phỏng đang chạy thì nút X chỉ ẩn Launcher xuống khay
            if let WindowEvent::CloseRequested { api, .. } = event {
                if client::is_running() {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::app_info,
            auth::auth_login,
            auth::auth_restore,
            auth::auth_check,
            auth::auth_change_password,
            auth::auth_logout,
            auth::client_get,
            auth::server_health,
            client::client_installed,
            client::client_install,
            client::client_cancel_install,
            client::client_launch,
            client::client_focus,
            client::client_status,
            app_minimize,
            app_quit,
        ])
        .run(tauri::generate_context!())
        .expect("Không khởi động được AGVS Launcher");
}
