# AGVS-Launcher

Ứng dụng desktop (Tauri v2) cho học viên AGVS: đăng nhập, xem bài được giao, tự cập nhật và mở bản mô phỏng Unity.

## Chạy nhanh

```bash
nvm use            # Node 22+
npm install
npm run dev        # giao diện trên trình duyệt: http://localhost:1420 (không cần Rust)
npm run tauri:dev  # cửa sổ desktop thật (cần Rust 1.90+ và MSVC Build Tools)
```

Để thử đăng nhập, chạy Backend và PostgreSQL rồi mở cửa sổ desktop. Mặc định Launcher gọi
`http://localhost:5000/api/v1`. Đặt `VITE_API_URL` trong `.env.development.local` nếu dùng địa chỉ khác,
sau đó chạy lại `npm run tauri:dev`. Dùng tài khoản Trainee, Instructor hoặc Training Manager từ Backend.

| Lệnh                  | Việc                             |
| --------------------- | -------------------------------- |
| `npm run build`       | kiểm tra type + build ra `dist/` |
| `npm run tauri:build` | đóng gói bộ cài Windows (NSIS)   |
| `npm run lint`        | ESLint, phải 0 warning           |

## Trước khi code

Đọc hết thư mục [`Agent-Rules/`](./Agent-Rules/00_READ_FIRST.md) (quy tắc, kiến trúc, giao diện, Git, Git, tiến độ). Nhánh làm việc tách từ
`develop`; `main` là bản demo. Xong task thì cập nhật `Agent-Rules/03_PROGRESS.md`.
