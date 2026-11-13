//! Lõi Rust của AGVS Launcher.

mod commands;
use commands::auth;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(auth::AuthState::new(env!("AGVS_API_URL")).expect("VITE_API_URL không hợp lệ"))
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .invoke_handler(tauri::generate_handler![
            commands::app_info,
            auth::auth_login,
            auth::auth_restore,
            auth::auth_check,
            auth::auth_change_password,
            auth::auth_logout,
            auth::client_get,
            auth::server_health,
        ])
        .run(tauri::generate_context!())
        .expect("Không khởi động được AGVS Launcher");
}
