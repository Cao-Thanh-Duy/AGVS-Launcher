# AGVS-Launcher

Ứng dụng desktop (Tauri v2) cho học viên AGVS: đăng nhập, xem bài được giao, tự cập nhật và mở bản mô phỏng Unity.

## Chạy nhanh

```bash
nvm use            # Node 22+
npm install
npm run dev        # giao diện trên trình duyệt: http://localhost:1420 (không cần Rust)
npm run tauri:dev  # cửa sổ desktop thật (cần Rust + MSVC Build Tools)
```

Đăng nhập thử (dữ liệu giả): tên bất kỳ + mật khẩu bất kỳ. Mật khẩu `sai` → báo sai mật khẩu; tên `instructor` →
báo sai vai trò.

| Lệnh                  | Việc                             |
| --------------------- | -------------------------------- |
| `npm run build`       | kiểm tra type + build ra `dist/` |
| `npm run tauri:build` | đóng gói bộ cài Windows (NSIS)   |
| `npm run lint`        | ESLint, phải 0 warning           |

## Trước khi code

Đọc hết thư mục [`Agent-Rules/`](./Agent-Rules/00_READ_FIRST.md) (quy tắc, kiến trúc, giao diện, Git, Git, tiến độ). Nhánh làm việc tách từ
`develop`; `main` là bản demo. Xong task thì cập nhật `Agent-Rules/03_PROGRESS.md`.
