use serde::Serialize;

pub mod auth;
pub mod client;
mod credentials;
pub mod install_dir;
mod simulator;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    pub version: String,
    pub os: String,
}

/// Thông tin Launcher cho màn hình (phiên bản, hệ điều hành). Gọi từ UI: `invoke('app_info')`.
#[tauri::command]
pub fn app_info(app: tauri::AppHandle) -> AppInfo {
    AppInfo {
        version: app.package_info().version.to_string(),
        os: std::env::consts::OS.to_string(),
    }
}
