# 03_PROGRESS.md — Tiến độ AGVS-Launcher

> Agent/thành viên: đọc mục **Đang mở** + 3 mục nhật ký mới nhất trước khi code. Xong việc thì thêm mục nhật ký
> MỚI LÊN ĐẦU (dùng mẫu cuối file) và cập nhật bảng trạng thái. Đổi quy ước → sửa file tương ứng trong `Agent-Rules/`.

## Trạng thái task Launcher

| Task   | Nội dung                                                | Trạng thái | Ghi chú                                 |
| ------ | ------------------------------------------------------- | ---------- | --------------------------------------- |
| CB-3.1 | Code base: cấu trúc Tauri v2, cấu hình, UI Login + Home | 🔄 Review  | 15/10 — chỉ UI + kiến trúc, dữ liệu giả |

## Đang mở

### Cần chốt với Backend (task 0.3)

- [ ] Đăng nhập cho Launcher: `POST /auth/login` trả gì cho Trainee (access/refresh token, hồ sơ, lớp). Từ chối
      Instructor/Admin bằng mã nào — UI đang dùng `AUTH_ROLE_NOT_ALLOWED` (xem `features/auth/api/authApi.ts`).
- [ ] Dữ liệu Home: bài tiếp theo, phút tập theo ngày, điểm TB/bài đạt, kịch bản gần đây — một endpoint tổng hợp
      hay ghép nhiều endpoint. Shape giả đang ở `features/home/types`.
- [ ] Bản mô phỏng mới nhất cho Launcher: `GET /releases/latest` (version, url, sha256, kích thước).

### Việc kỹ thuật còn treo

- [ ] **Máy dev chưa có Rust** → phần `src-tauri/` mới viết, CHƯA compile. Cài `winget install Rustlang.Rustup` +
      VS Build Tools (C++) rồi chạy `npm run tauri:dev` để kiểm tra cửa sổ thật, thanh tiêu đề tự vẽ, quyền.
- [ ] Lưu phiên đăng nhập: hiện chỉ giữ trong bộ nhớ. Làm command Rust lưu refresh token vào Windows Credential
      Manager (keyring), không dùng `localStorage`.
- [ ] Nút "Vào mô phỏng" chưa làm gì: cần command Rust `launch_simulator` (mở Unity kèm token, theo dõi tiến trình).
- [ ] Cập nhật bản mô phỏng: tải nền + kiểm tra SHA-256 + tiến độ trên TopBar.
- [ ] Bundle JS ~520 KB (React + Radix + Router + Query). Khi thêm màn mới: lazy-load route.
- [ ] Ảnh nền là footage Pexels; có ảnh chụp từ Unity thì thay trong `public/media` (giữ tên file).

## Nhật ký (mới nhất ở trên)

### 2026-10-16 · CB-3.1 (bổ sung) · Thư mục Agent-Rules + nhánh develop

**Đã làm**: Gom file quy tắc vào `Agent-Rules/` (00_READ_FIRST, 01_PROJECT_RULES ← AGENTS.md cũ, 02_GIT_WORKFLOW ←
§9 Git cũ, 03_PROGRESS ← PROGRESS.md cũ). Root chỉ còn `AGENTS.md` + `CLAUDE.md` dạng "cổng vào" bắt Agent đọc hết
thư mục. Tạo nhánh `develop` từ `main`; hook pre-push chặn cả `main` và `develop`.
**Quyết định**: Luồng `feature → develop → main`: `main` là bản demo, chỉ Cao Thành Duy merge từ `develop` sau khi
kiểm tra (02 §5). Feature squash vào `develop`; `develop` → `main` dùng merge commit để 2 nhánh không lệch.
**Kiểm tra**: hook với ref `main`/`develop` → bị chặn; nhánh `chore/…` → qua.
**Ảnh hưởng Agent-Rules**: tạo thư mục; 01 §0, §9, §10 sửa; 02 mới.

### 2026-10-15 · CB-3.1 · Code base Launcher (Tauri v2) + UI Login, Home

**Đã làm**

- Tauri v2: `src-tauri/` (Cargo.toml, main.rs, lib.rs, command mẫu `app_info`), `tauri.conf.json` (cửa sổ 1280×800,
  tối thiểu 1100×700, không viền, CSP), capability chỉ mở quyền kéo/thu nhỏ/phóng to/đóng cửa sổ, bộ icon app sinh
  từ logo AGVS.
- Frontend: Vite 8 + React 19 + TS 5.9 strict, Tailwind v4 + shadcn/ui (button, input, label, checkbox, card,
  badge, avatar, tooltip, skeleton), React Router 8 (hash), TanStack Query 5, axios client (giống Web).
- Cấu trúc `app / api / components{ui,layout} / features{auth,home} / shared`, ESLint + Prettier (+ plugin sắp
  class Tailwind) + husky (pre-commit lint-staged, pre-push chặn `main`), `.env.*`.
- UI **Login**: ảnh sân đỗ đêm + thông điệp; biểu mẫu tên đăng nhập, mật khẩu (hiện/ẩn), ghi nhớ tên, báo lỗi theo
  mã, đang đăng nhập; chân trang trạng thái máy chủ + phiên bản.
- UI **Home** (biến tấu từ ảnh mẫu launcher game): thanh icon dọc (Trang chủ, Bài được giao, Kết quả, Thư viện xe
  360°, Cài đặt, Đăng xuất), trạng thái bản mô phỏng + học viên, bài tiếp theo chữ lớn + nút "Vào mô phỏng", 3 thẻ
  Hoạt động tuần / Thống kê / Kịch bản gần đây; đang tải có skeleton. Các mục khác: màn chờ.
- Thanh tiêu đề tự vẽ (`TitleBar`) dùng được cả trên trình duyệt (`shared/lib/tauri.ts` bỏ qua khi không có Tauri).
- Icon AGVS riêng (`AgvsIcons.tsx`), ảnh lấy từ footage Pexels đã dùng ở AGVS_Web.

**Quyết định**

- Tailwind + shadcn/ui (người dùng cho phép) thay vì CSS Modules như Web: launcher là app nhiều control, shadcn cho
  sẵn component có hỗ trợ bàn phím; token vẫn cùng bộ nhận diện với Web.
- Hash router vì app Tauri phục vụ file tĩnh.
- Đăng nhập + dữ liệu Home là **giả lập** (task chỉ yêu cầu UI + kiến trúc). Mật khẩu `sai` → lỗi sai mật khẩu;
  tên `instructor` → lỗi không đúng vai trò.
- Không lưu token trong WebView; để Rust lo ở task sau.

**Kiểm tra**: `npm run lint` sạch · `npm run build` qua · chạy `npm run dev` ở 1280×800: Login (lỗi sai mật khẩu,
đăng nhập được), Home (đủ thẻ, mục đang chọn trên thanh icon). **Chưa chạy `tauri dev`** (máy chưa có Rust).

**Ảnh hưởng AGENTS.md**: tạo mới toàn bộ.

**Gợi ý cho người làm tiếp**: cài Rust, chạy `npm run tauri:dev`; làm command `launch_simulator` và lưu token trong
`src-tauri/src/commands/`; thay `loginMock` bằng `http.post` khi Backend chốt API.

---

## Mẫu mục nhật ký

```md
### YYYY-MM-DD · <TASK-ID> · <tên ngắn>

**Đã làm**: …
**Quyết định**: … (vì sao chọn cách này)
**Kiểm tra**: lint/build, chạy dev/tauri dev
**Ảnh hưởng Agent-Rules**: không / file 01 §… / 02 đã sửa
**Gợi ý cho người làm tiếp**: …
```
