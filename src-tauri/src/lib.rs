//! Lõi Rust của AGVS Launcher.
//! CB-3.1 mới có khung + 1 command mẫu. Các việc cần quyền hệ thống (tải bản mô phỏng, kiểm tra SHA-256,
//! mở Unity kèm token) sẽ thêm thành command trong `commands/` ở task sau — UI gọi qua `invoke`.

mod commands;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .invoke_handler(tauri::generate_handler![commands::app_info])
        .run(tauri::generate_context!())
        .expect("Không khởi động được AGVS Launcher");
}
