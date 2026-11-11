use std::{env, fs};

fn main() {
    let mode = if env::var("PROFILE").as_deref() == Ok("debug") {
        "development"
    } else {
        "production"
    };
    println!("cargo:rerun-if-env-changed=VITE_API_URL");
    let mut api_url = None;
    for file in [format!("../.env.{mode}"), format!("../.env.{mode}.local")] {
        println!("cargo:rerun-if-changed={file}");
        if let Ok(contents) = fs::read_to_string(file) {
            for line in contents.lines() {
                if let Some(value) = line.trim().strip_prefix("VITE_API_URL=") {
                    api_url = Some(value.trim().trim_matches(['"', '\'']).to_owned());
                }
            }
        }
    }
    let api_url = env::var("VITE_API_URL")
        .ok()
        .or(api_url)
        .expect("Thiếu VITE_API_URL, xem .env.example");
    assert!(
        !api_url.contains(['\r', '\n']),
        "VITE_API_URL phải nằm trên một dòng"
    );
    // Rust dùng URL của bản build để WebView không thể chuyển token sang máy chủ khác.
    println!("cargo:rustc-env=AGVS_API_URL={api_url}");
    tauri_build::build()
}
