# 03_PROGRESS.md — Tiến độ AGVS-Launcher

> Agent/thành viên: đọc mục **Đang mở** + 3 mục nhật ký mới nhất trước khi code. Xong việc thì thêm mục nhật ký
> MỚI LÊN ĐẦU (dùng mẫu cuối file) và cập nhật bảng trạng thái. Đổi quy ước → sửa file tương ứng trong `Agent-Rules/`.

## Trạng thái task Launcher

| Task          | Nội dung                                                                            | Trạng thái  | Ghi chú                                  |
| ------------- | ----------------------------------------------------------------------------------- | ----------- | ---------------------------------------- |
| CB-3.1        | Code base: cấu trúc Tauri v2, cấu hình, UI Login + Home                             | ✅ Xong     | 15/10 — chỉ UI + kiến trúc, dữ liệu giả  |
| L-UI-01       | Màn đăng nhập L-01: 3 vai trò, Ghi nhớ, lỗi theo mã, chuyển P-01                    | ✅ Xong     | Đã merge vào develop (#16)               |
| L-UI-02       | Trang chủ L-02: người dùng, phiên bản, cập nhật, mở mô phỏng                        | 🔄 Đang làm | UI + mock trên feature/L-UI-02-home (#9) |
| L-UI-03       | Hồ sơ P-01 và đổi mật khẩu                                                          | ✅ Xong UI  | Mock, chờ review (#10)                   |
| L-UI-04…07    | Khay, thông báo, điều hướng, rà soát                                                | ⏳ Chưa     | giao NQLanh (#11–#14)                    |
| 1.10 / CB-3.2 | Nối API thật, command Rust (keyring, tải + SHA, vé + mở Unity, theo dõi tiến trình) | ⏳ Chưa     |                                          |

## Đang mở

### Hợp đồng với Backend (task 0.3 — đã chốt, contract.4; Backend đã có code auth)

- [x] Đăng nhập `POST /auth/login` (`client: "launcher"`, `rememberMe`) → `{ accessToken, expiresIn, refreshToken, user }`;
      Admin bị từ chối `AUTH_ROLE_NOT_ALLOWED`; Trainee, Instructor, Training Manager được vào.
- [x] Bản mô phỏng: `GET /client/version` (version, mandatory, downloadUrl, sha256, sizeBytes, releaseNotes, releasedAt).
- [x] Vé mở Unity: `POST /auth/launch-ticket` → `{ ticket, expiresAt }`.
- [ ] Số bài được giao đang mở cho L-02: lấy từ `GET /client/exercises` (`assigned`) — dữ liệu Home dạng dashboard cũ
      (phút tập, điểm TB, kịch bản gần đây) **bỏ** theo SRS.

### Việc kỹ thuật còn treo

- [ ] Launcher tự cập nhật: thay `agvs.example.com` trong `tauri.conf.json` bằng tên miền thật; khi có `launch_simulator`, chặn cài lúc Unity đang chạy.
- [ ] **Máy dev chưa có Rust** → phần `src-tauri/` mới viết, CHƯA compile. Cài `winget install Rustlang.Rustup` +
      VS Build Tools (C++) rồi chạy `npm run tauri:dev` để kiểm tra cửa sổ thật, thanh tiêu đề tự vẽ, quyền.
- [ ] Lưu phiên đăng nhập: hiện chỉ giữ trong bộ nhớ. Làm command Rust lưu refresh token vào Windows Credential
      Manager (keyring), không dùng `localStorage`.
- [ ] Nút "Vào mô phỏng" chưa làm gì: cần command Rust `launch_simulator` (xin vé → mở Unity với `--launch-ticket`,
      theo dõi tiến trình, đọc file trạng thái, đóng lịch sự khi thoát).
- [ ] Cập nhật bản mô phỏng: tải nền + kiểm tra SHA-256 + tiến độ trên TopBar.
- [ ] Bundle JS ~520 KB (React + Radix + Router + Query). Khi thêm màn mới: lazy-load route.
- [ ] Ảnh nền là footage Pexels; có ảnh chụp từ Unity thì thay trong `public/media` (giữ tên file).

## Nhật ký (mới nhất ở trên)

### 2026-11-13 · L-UI-03 · Hồ sơ P-01 và đổi mật khẩu

**Đã làm** hộp thoại hồ sơ chỉ đọc và đổi mật khẩu từ L-02. Mật khẩu tạm mở P-01 bắt buộc, chặn Home cho đến khi
đổi thành công hoặc đăng xuất. Xử lý sai mật khẩu hiện tại, xác nhận không khớp và thông báo MSG-09.

**Quyết định** dùng SRS v7.0 trên Drive (§3.2.3, P-01, MSG-09 và MSG-20). Checklist giữ yêu cầu chữ hoa và chữ
thường của issue #10. Phiên và mật khẩu demo chỉ tồn tại trong bộ nhớ của lần chạy Launcher.

**Kiểm tra** bằng `npm run lint`, `npm run build` và `npm run dev` ở 1280×800 và 1100×700. Thử mở/đóng hộp thoại,
kiểm tra điều kiện trực tiếp, sai mật khẩu hiện tại, lưu thành công, chặn đóng ở luồng bắt buộc và đăng nhập lại
bằng mật khẩu mới. Ảnh ở `docs/screenshots/l-ui-03/`.

**Ảnh hưởng Agent-Rules** cập nhật trạng thái và nhật ký trong 03.

### 2026-11-07 · 0.4 · Agent-Rules khớp baseline v7.0

**Đã làm**: 01 §1 nguồn nghiệp vụ v7.0 + contract.6. Launcher không đổi hành vi.
**Quyết định** (Duy chốt 07/11): bài duyệt xong là READY; Training Manager publish thành PUBLISHED (thư viện luyện tập, không cần vào lớp) hoặc withdraw về READY (UC-49).
**Kiểm tra**: chỉ đổi tài liệu.
**Thay đổi hợp đồng API**: dùng contract.6.
**Ảnh hưởng Agent-Rules**: 01 §1; 03.

### 2026-10-31 · 0.3 · Launcher tự cập nhật (SRS v6.6, BR-45, contract.5)

**Đã làm**: `tauri-plugin-updater`, `tauri-plugin-process`; `createUpdaterArtifacts`; quyền `updater:default`, `process:allow-restart`;
`features/launcher-update` hiện MSG-81, MSG-82 trước L-01; `checkLauncherUpdate` trong `shared/lib/tauri.ts`.
**Quyết định** (Duy chốt 31/10): Launcher tự cập nhật; bản bắt buộc tự cài ngay, bản thường cho bỏ qua một lần.
**Kiểm tra**: lint, build. Máy chưa có Rust nên `src-tauri/` CHƯA compile, luồng cập nhật thật chưa chạy.
**Thay đổi hợp đồng API**: dùng `GET /launcher/update`.
**Ảnh hưởng Agent-Rules**: 01 §1, §2, §7; 03.

### 2026-10-26 · L-UI-02 · Trang chủ L-02 theo SRS v6.5

**Đã làm**: thay dashboard cũ bằng Home hiển thị tên, avatar, vai trò; phiên bản trên máy và bản phát hành; bài đang
mở và hạn gần nhất chỉ cho học viên; thông điệp trình diễn/chạy thử cho Instructor và Training Manager; trạng thái
Simulation Client; nút Vào mô phỏng, Kiểm tra cập nhật, Hồ sơ và Đăng xuất. Bỏ các thẻ phút luyện tập, thống kê và
kịch bản gần đây không có trong L-02. Bổ sung điểm vào P-01 xem trước cho người dùng không bị bắt đổi mật khẩu.

**Quyết định**: toàn bộ dữ liệu Home và chuyển trạng thái cập nhật là mock ở `features/home/api`; bản dev có bộ chọn
trạng thái để xem đang kiểm tra, mới nhất, tùy chọn, bắt buộc, tải/hủy, SHA-256, cài, lỗi tải/checksum và chưa cài.
Bản bắt buộc/chưa cài khóa nút Vào mô phỏng; bản tùy chọn lỗi tải vẫn có thể dùng bản đã cài. Không tải tệp, không
gọi API hay command Rust; tích hợp thật thuộc 1.10 / CB-3.2. P-01 hoàn chỉnh thuộc L-UI-03.

**Kiểm tra**: `npm run lint` và `npm run build` qua; xem trình duyệt ở 1280×800, 1280×720 và 1100×700; thử ba
vai trò, các trạng thái cập nhật, khóa nút, hủy và hoàn tất tải giả lập, Hồ sơ và Đăng xuất. Chưa chạy
`tauri:dev` vì không đổi Rust.

**Ảnh hưởng Agent-Rules**: chỉ cập nhật trạng thái và nhật ký trong 03.

### 2026-10-26 · L-UI-01 · Màn đăng nhập L-01 theo SRS v6.5

**Đã làm**: cập nhật UI và mock cho Trainee, Instructor, Training Manager; Admin bị từ chối. Ô Ghi nhớ đăng nhập mặc
định tắt, bỏ ghi tên đăng nhập vào localStorage, thêm hướng dẫn quên mật khẩu, lỗi inline theo mã API (kể cả lockedUntil
và mất mạng), trạng thái đang gửi. `mustChangePassword` chuyển vào P-01 bắt buộc và chặn Home; biểu mẫu đổi mật khẩu
hoàn chỉnh thuộc L-UI-03. Bỏ nhãn máy chủ đang hoạt động giả khỏi màn đăng nhập.

**Quyết định**: tiếp tục dùng mock ở `features/auth/api`, không gọi API thật, không lưu token; P-01 chỉ có điểm vào và
thông báo vì thay đổi mật khẩu là task L-UI-03. Home hiện vẫn là dashboard giả dành cho học viên, sẽ sửa ở L-UI-02.

**Kiểm tra**: `npm run lint` và `npm run build` qua; xem trình duyệt ở 1280×800 và 1100×700; thử 3 vai trò, Admin,
mọi mã lỗi, mất mạng, Enter, focus, hiện/ẩn mật khẩu và khóa ô nhập khi gửi. Chưa chạy `tauri:dev` vì không đổi Rust.

**Ảnh hưởng Agent-Rules**: chỉ cập nhật trạng thái và nhật ký trong 03.

### 2026-10-26 · 0.3 · Agent-Rules khớp SRS v6.5

**Đã làm**: 01 §1 (Launcher cho Trainee + Instructor + Training Manager; bảng việc theo SRS L-01/L-02/P-01; các trang Bài
được giao / Kết quả / Thư viện xe thuộc Unity), §7 thêm mục "Đăng nhập, phiên, mở Unity" (Ghi nhớ + keyring, phiên 8h,
một phiên Launcher, vé dùng một lần, Launcher luôn mở + file trạng thái, MSG-79/80, `/client/version`); 03 hợp đồng đã chốt.
**Ảnh hưởng Agent-Rules**: 01 §1, §7; 03.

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
