// Ẩn cửa sổ console khi chạy bản release trên Windows
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    // Bộ gỡ Launcher gọi `--remove-client` để xóa bản mô phỏng (windows/hooks.nsh) — không mở cửa sổ
    if std::env::args().any(|arg| arg == "--remove-client") {
        std::process::exit(agvs_launcher_lib::remove_client_cli());
    }
    agvs_launcher_lib::run()
}
