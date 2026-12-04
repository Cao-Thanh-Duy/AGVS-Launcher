# 01_PROJECT_RULES.md — Quy tắc & kiến trúc AGVS-Launcher

> File này dành cho **AI Agent (Claude Code, Cursor, Copilot, Codex…) và thành viên nhóm**. Đọc HẾT trước khi viết
> dòng code đầu tiên. Đi kèm với [`03_PROGRESS.md`](./03_PROGRESS.md) (tiến độ + quyết định gần nhất).
> Repo anh em: AGVS-Web (`https://github.com/Cao-Thanh-Duy/AGVS-Web`) — cùng quy ước code, cùng bộ nhận diện.

## 0. Quy trình bắt buộc cho Agent

1. Đọc HẾT thư mục `Agent-Rules/` theo thứ tự 00 → 03 (file này là 01) → trong `03_PROGRESS.md` đọc kỹ (mục "Đang mở" + 3 mục nhật ký gần nhất).
2. Làm task theo đúng ID trên GitHub Project (ví dụ `CB-3.1`, `2.3`). Không làm lan sang task khác.
3. Trước khi báo xong: `npm run lint` · `npm run build` sạch; xem giao diện bằng `npm run dev` (trình duyệt) và, nếu
   máy có Rust, `npm run tauri:dev` (cửa sổ thật).
4. **Cập nhật `03_PROGRESS.md`**: thêm 1 mục nhật ký lên ĐẦU phần Nhật ký, sửa bảng trạng thái.
5. Đổi quy ước/kiến trúc/thư viện/token giao diện → **sửa luôn file quy tắc liên quan trong `Agent-Rules/` trong cùng commit**, ghi "Ảnh hưởng Agent-Rules: …" trong nhật ký.
6. Không tự ý đổi hợp đồng API. Thiếu field/endpoint → ghi vào `03_PROGRESS.md` mục "Cần chốt với Backend".

## 1. Bối cảnh

AGVS (Airport Ground Vehicle Simulation System) — mô phỏng đào tạo xe **BLISS-FOX F16D** (kéo đẩy tàu bay dùng
towbar) và **BLISS-FOX F4D** (xe đầu kéo). 5 sản phẩm: Unity client · **Launcher (repo này)** · Web · Backend
ASP.NET Core · CSDL PostgreSQL. Nguồn nghiệp vụ: **baseline v7.0** chốt với GVHD 07/11/2026 — phiếu đăng ký v7.0, SRS v7.0, SDD v7.0, Use case v7.0 (49 UC), ERD v7.0
(bản sao PDF + text + sơ đồ: `AGVS-Backend/docs/reports`, `AGVS-Backend/docs/diagrams`; bản gốc `AGVS_Material/Materials/Report_Main`) — phần của Launcher: SRS 3.2.1, 3.2.2, 3.8.1, 3.8.2; Table 6 L-01, L-02, P-01;
BR-01–03, BR-05, BR-42–45; hợp đồng API chuẩn: **`AGVS-Backend/docs/api/openapi.yaml`** (contract.6).

Launcher là **cửa vào Simulation Client** cho **Trainee, Instructor, Training Manager** (CLIENT_ACCESS); Admin dùng
Portal và bị từ chối ở đăng nhập (`AUTH_ROLE_NOT_ALLOWED`, MSG-30).

| Việc (theo SRS v7.0)                                                        | Trạng thái                                                               |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| L-01 Đăng nhập: 3 vai trò, ô Ghi nhớ, lỗi theo mã, bắt đổi mật khẩu         | UI cũ (chỉ Trainee) → sửa ở L-UI-01                                      |
| L-02 Trang chủ: người dùng + vai trò, phiên bản, cập nhật, Launch, bài giao | UI cũ (dashboard giả) → làm lại L-UI-02                                  |
| P-01 Hồ sơ + đổi mật khẩu (kể cả bắt buộc lần đầu)                          | Trang `/profile` trong khung; bắt buộc lần đầu ở `/change-password`      |
| Kiểm tra / tải bản mô phỏng, đối chiếu SHA-256, bản bắt buộc khoá Launch    | Xong (LCH-03): `commands/client.rs`, `hooks/useClientUpdate.ts`          |
| Mở Unity bằng **vé dùng một lần**, Launcher **luôn mở** + trạng thái + khay | Xong (LCH-03): `client_launch`, `client_status`, khay ở `lib.rs`         |
| Bài được giao / Kết quả / Thư viện xe 360° trên thanh bên                   | **Không thuộc Launcher** (Unity S-04, S-07, S-03) → đã bỏ route (LCH-09) |

## 2. Công nghệ

| Mảng          | Dùng                                                                    | Ghi chú                                                         |
| ------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------- |
| Desktop shell | **Tauri v2** (Rust, WebView2 trên Windows)                              | `src-tauri/`; cần Rust 1.90+ và MSVC Build Tools                |
| Build web     | Vite 8, TypeScript 5.9 `strict` + `noUncheckedIndexedAccess`            | Node ≥ 22; dev server cổng **1420** (cố định cho Tauri)         |
| UI            | React 19                                                                |                                                                 |
| Style         | **Tailwind CSS v4** + **shadcn/ui** (Radix, `class-variance-authority`) | Token ở `src/shared/styles/globals.css`; `components.json`      |
| Icon          | lucide-react (tiện ích) + `shared/icons/AgvsIcons.tsx` (icon nghiệp vụ) |                                                                 |
| Router        | React Router 8 — **`createHashRouter`**                                 | App chạy từ file tĩnh, không có server trả index.html           |
| Server state  | TanStack Query 5                                                        | Mọi lấy dữ liệu qua `useQuery`/`useMutation`                    |
| HTTP          | axios — instance duy nhất `src/api/client.ts`                           | Giống AGVS_Web                                                  |
| Auth desktop  | `reqwest` + `tokio` trong Rust, `windows-sys` cho Win32                 | Giữ token trong Rust, dùng Credential Manager và gửi WM_CLOSE   |
| Font          | Manrope (variable), JetBrains Mono — self-host `@fontsource-variable`   | Không dùng CDN (app phải chạy offline); Manrope có tiếng Việt   |
| Tự cập nhật   | `tauri-plugin-updater`, `tauri-plugin-process`                          | Launcher tự cập nhật từ gói ký (BR-45)                          |
| Hộp thoại     | `tauri-plugin-dialog` (chỉ gọi từ Rust)                                 | Hộp chọn thư mục của Windows ở Cài đặt (LCH-04)                 |
| Mở từ Web     | `tauri-plugin-deep-link`, `tauri-plugin-single-instance` (deep-link)    | Scheme `agvs-launcher://`, một tiến trình Launcher (LCH-07)     |
| Thông báo     | `tauri-plugin-notification` (chỉ gọi từ Rust)                           | Cài xong bản mô phỏng, mô phỏng đóng vì lỗi (LCH-09)            |
| Chất lượng    | ESLint 10 (flat), Prettier 3 + `prettier-plugin-tailwindcss`, husky     | pre-commit: lint-staged; pre-push: chặn `main` + lint/typecheck |

Thêm thư viện mới: phải có lý do, ghi vào bảng trên + nhật ký PROGRESS. Thêm component shadcn: viết vào
`src/components/ui/` đúng kiểu file đang có (function component, `data-slot`, `cn`).

## 3. Lệnh

```bash
npm install          # lần đầu (tự cài husky hook)
npm run dev          # chỉ giao diện trên trình duyệt (http://localhost:1420) — không cần Rust
npm run tauri:dev    # cửa sổ desktop thật (cần Rust)
npm run tauri:build  # đóng gói bộ cài NSIS (cần Rust)
npm run lint         # phải 0 warning
npm run build        # tsc -b + vite build
npm run format       # prettier toàn repo
```

Cài Rust trên Windows: `winget install Rustlang.Rustup` + Visual Studio Build Tools (workload "Desktop development
with C++"). WebView2 có sẵn trên Windows 10/11.

Biến môi trường: `.env.development` (Backend thật ở `http://localhost:5000/api/v1`) và `.env.production`.
Ghi đè ở `.env.development.local` hoặc đặt `VITE_API_URL` trước khi chạy `npm run tauri:dev`.
`src-tauri/build.rs` nạp URL vào lúc biên dịch. Bản phát hành dùng HTTPS, còn HTTP loopback dành cho bản debug.
Biến mới dùng ở UI khai báo ở `src/vite-env.d.ts` + `.env.example`, đọc qua `src/shared/constants/env.ts`.
**Không đặt secret vào `VITE_*`** (bị đóng gói vào app).

## 4. Cấu trúc thư mục

```
src/
├─ app/                    # khởi động: router.tsx, providers.tsx, AppShell.tsx (khung sau đăng nhập)
├─ api/                    # client.ts (axios, toApiError) — dùng chung
├─ components/
│  ├─ ui/                  # shadcn/ui: button, input, card, badge, avatar, tooltip, checkbox, switch, popover, label, skeleton
│  └─ layout/              # WindowFrame (thanh tiêu đề + khung bo góc), TitleBar, IconRail (thanh điều hướng dọc)
├─ features/<name>/        # MỖI tính năng một thư mục, tự chứa
│  ├─ api/                 #   hàm gọi API + hook React Query (<name>Api.ts)
│  ├─ components/          #   component chỉ feature này dùng
│  ├─ hooks/               #   context/hook riêng feature
│  ├─ pages/               #   component gắn vào route
│  ├─ types/               #   type riêng feature
│  └─ index.ts             #   PUBLIC API — nơi khác chỉ import từ đây
├─ shared/
│  ├─ components/          # component dùng ≥ 2 feature (StatusPill)
│  ├─ hooks/               # hook dùng chung (useServerStatus)
│  ├─ constants/           # env.ts, routes.ts, media.ts
│  ├─ icons/               # AgvsIcons.tsx — icon riêng AGVS
│  ├─ lib/                 # utils.ts (cn), format.ts (vi-VN), tauri.ts (API cửa sổ, chạy được cả ngoài Tauri)
│  └─ styles/globals.css   # Tailwind + token
└─ main.tsx
src-tauri/
├─ src/main.rs, lib.rs     # khởi động Tauri
├─ src/commands/           # command Rust UI gọi qua invoke() — mỗi nhóm việc một file
├─ capabilities/           # quyền của cửa sổ (chỉ mở đúng quyền cần dùng)
├─ icons/                  # sinh bằng `npx tauri icon <png 1024>`
└─ tauri.conf.json         # cửa sổ 1280×800, không viền, CSP
public/media/              # ảnh tĩnh — nguồn + giấy phép: public/media/README.md
```

## 5. Quy tắc phụ thuộc (ESLint đang ép)

```
app ──▶ features ──▶ components · shared · api
                ╳ features khác (chỉ qua "@/features/<name>" = index.ts)
components, shared ──╳──▶ features
```

- Ngoài feature: alias `@/…`. Cấm `../../`. Trong cùng feature: đường dẫn tương đối.
- Cần dữ liệu đăng nhập ở khung app → đặt ở `src/app/` (vd. `AppShell`), không đặt trong `components/`.

## 6. Quy ước code

- Component: function + **named export**, file `PascalCase.tsx` (riêng `components/ui/*` giữ tên thường kiểu shadcn).
  Hook `useXxx.ts`. Không default export.
- Style bằng class Tailwind; gộp class bằng `cn()`. **Không viết màu/khoảng cách cứng** khi token đã có
  (`bg-brand`, `text-muted-foreground`…). Giá trị lẻ chỉ dùng cho bố cục đặc thù (vd. chiều rộng thanh icon).
- Không `any`. Import type dùng `import type`.
- Không hardcode: route → `ROUTES`, URL API → `env`, đường dẫn ảnh → `MEDIA`.
- **Comment tiếng Việt ở chỗ dễ sai / có lý do không hiển nhiên.** Định danh tiếng Anh; chữ hiển thị tiếng Việt.
- Ngày giờ, số: `shared/lib/format.ts` (vi-VN).
- Gọi API cửa sổ/hệ thống qua `shared/lib/tauri.ts` (tự bỏ qua khi chạy trên trình duyệt), không gọi
  `@tauri-apps/api` rải rác.

## 7. Gọi API & Rust

- Hàm gọi API ở `features/<name>/api/<name>Api.ts`, dùng `http` từ `@/api/client`. Component không gọi axios.
- queryKey: `[feature, resource, ...params]`. Lỗi chuẩn `{ code, message, details[] }` → `toApiError()`; hiển
  thị theo `code`, nói chuyện gì xảy ra + làm gì tiếp.
- Home (L-UI-09): app desktop gọi command Rust `client_get` (chỉ `client/version`, `client/exercises`) và `server_health`
  (`GET /health`) bằng URL + token của Rust; chạy trên trình duyệt thì `homeApi.ts` dùng dữ liệu giả. Đăng nhập, kiểm tra
  phiên, đổi mật khẩu và đăng xuất dùng `authApi.ts` gọi command Rust. Bản trên máy và tải/cài vẫn giả lập (CB-3.2).
- Việc cần quyền hệ thống (tải file, kiểm tra SHA-256, mở Unity, lưu token an toàn) → **command Rust** trong
  `src-tauri/src/commands/`, UI gọi `invoke()`. Không lưu token trong `localStorage`.

### Đăng nhập, phiên, mở Unity (SRS v7.0, Backend task 1.21)

- `POST /auth/login { username, password, client: "launcher", rememberMe }`. **Ghi nhớ** (mặc định tắt, BR-44): bật →
  lưu refresh token vào **Windows Credential Manager** (command Rust); tắt → không lưu gì, đóng Launcher là đăng xuất.
  Không bao giờ lưu mật khẩu. Quên mật khẩu: không tự khôi phục — Admin cấp mật khẩu tạm.
- Access token 15 phút, refresh xoay vòng (`/auth/refresh` gửi `refreshToken` trong body), phiên tối đa 8 giờ (BR-02).
  Các command xác thực dùng chung khóa phiên trong Rust. Khi bật Ghi nhớ, mỗi lần xoay cập nhật refresh token
  và giữ nguyên thời điểm hết phiên trong Windows Credential Manager. WebView chỉ nhận hồ sơ người dùng.
  Sai 5 lần / 15 phút → `AUTH_ACCOUNT_LOCKED` (`lockedUntil`), đếm chung với Portal (BR-01).
- **Một phiên Launcher / tài khoản** (BR-43): đăng nhập ở máy khác → máy cũ nhận 401 `AUTH_SESSION_REPLACED` → hiện
  MSG-80, đóng Unity, về L-01. Launcher gọi `GET /me` mỗi 30 giây khi có phiên và khi cửa sổ lấy lại focus.
- **Mở Unity** (3.8.2): `POST /auth/launch-ticket` → chạy `AGVS.exe --launch-ticket=<vé> --api=<url> [--exercise] [--lang]`
  (vé 60 giây, dùng 1 lần). **Không truyền access token qua dòng lệnh.** Chỉ 1 Unity mỗi Launcher (BR-03).
- **Launcher luôn mở** khi Unity chạy (BR-42): thu xuống khay, nút X chỉ ẩn; đọc
  `%LOCALAPPDATA%\AGVS\client-status.json` (Unity ghi, không chứa token) để hiện trạng thái trên L-02 và tooltip khay.
  Thoát / Đăng xuất khi đang có phiên → **MSG-79** → gửi tín hiệu đóng cửa sổ Unity (không kill) để Unity lưu phiên
  ABORTED. LCH-01 tìm tiến trình `AGVS.exe` trong phiên Windows hiện tại và đợi tiến trình thoát trước khi gọi
  API đăng xuất để Unity còn token gửi kết quả. Launcher crash → Unity chạy tiếp bằng token riêng.
- Cập nhật: `GET /client/version` (`mandatory` → khoá Launch tới khi cài xong, BR-03), tải gói, đối chiếu SHA-256.
  Trang chủ hỏi lại 2 phút một lần (cả khi ẩn ở khay) và khi cửa sổ lấy lại focus, có bản mới thì thông báo Windows (`app_notify_update`, LCH-10).
  **Đã làm (LCH-03)**: bản cài ở `%LOCALAPPDATA%\AGVS\Client\<version>\`, `installed.json` ghi bản đang dùng + đường dẫn
  `AGVS.exe` (ở gốc zip hoặc một thư mục con). `client_install` tải (HTTPS; bản debug cho phép loopback HTTP), tính SHA-256
  khi tải, sai mã → xóa gói; giải nén vào `<version>.staging` rồi đổi tên (chặn zip slip), xóa bản cũ. Tiến độ gửi qua sự
  kiện `client-install-progress`; `client_cancel_install` hủy. Không cài khi Unity đang chạy.
  **Tải tiếp + dung lượng (LCH-09)**: file dở `downloads/<version>-<12 ký tự SHA>.zip.part`; đứt mạng thì giữ file, tự tải tiếp bằng
  `Range` tối đa 4 lần, hết lượt báo MSG-05 và lần bấm Thử lại tải nốt (Backend `/downloads` trả 206). Người dùng hủy, sai SHA, gói
  lớn hơn bản phát hành → xóa file dở. Trước khi tải kiểm chỗ trống (phần còn tải + cỡ gói + 200 MB), trước khi giải nén kiểm theo
  tổng cỡ file trong zip → `CLIENT_DISK_FULL` (MSG-22, nêu số GB cần / còn).
- **Thư mục cài (LCH-04)**: mặc định `%LOCALAPPDATA%\AGVS\Client`; Cài đặt đổi được → lưu `clientDir` trong
  `%LOCALAPPDATA%\AGVS\launcher-settings.json`; mọi command đọc thư mục qua `install_dir::client_dir()` (không tự ghép đường dẫn).
  `client_pick_install_dir` mở hộp chọn (`tauri-plugin-dialog` gọi từ Rust, không cấp quyền dialog cho WebView); thư mục có dữ
  liệu khác thì cài vào con `AGVS Client`. `client_set_install_dir` kiểm quyền ghi, chuyển bản đang cài (cùng ổ đổi tên, khác ổ chép
  rồi xóa; lỗi → giữ bản cũ), không chạy khi Unity mở hoặc đang tải / cài (dùng chung khóa `ClientState.installing`).
  `client-status.json` của Unity vẫn ở `%LOCALAPPDATA%\AGVS`.
- **Mở từ Web Portal (LCH-07)**: nút "Chạy thử trong mô phỏng" ở W-08 mở `agvs-launcher://test-run?exercise=<id phiên bản>`.
  `tauri.conf.json` `plugins.deep-link.desktop.schemes` → bộ cài NSIS đăng ký scheme; bản dev tự đăng ký (`register_all`, chỉ
  `debug_assertions`). `single-instance` đăng ký đầu tiên: Launcher đang mở thì đưa cửa sổ lên và chuyển đường dẫn sang
  `deep_link::handle_urls`, không mở tiến trình thứ hai. Rust gửi `test-run-requested` + giữ yêu cầu trong `PendingTestRun`
  (mở mới bằng đường dẫn, UI chưa kịp nghe) → `app/TestRunNotice` lấy bằng `deep_link_take`; nút **Mở trong mô phỏng** gọi `client_launch` kèm `exerciseId` (LCH-08).
  Chỉ nhận `exercise` dạng uuid. Unity nhận `--exercise=<id phiên bản>` thì lần đầu vào Main Menu mở thẳng chi tiết bài đó (bài nháp → Chạy thử).
- **Gỡ bản mô phỏng (LCH-06)**: `client_uninstall` (Cài đặt ▸ Gỡ bản mô phỏng) và `agvs-launcher.exe --remove-client` (bộ gỡ
  Launcher gọi qua hook NSIS `src-tauri/windows/hooks.nsh`, hỏi trước khi xóa, bỏ qua khi tự cập nhật `/UPDATE` hoặc gỡ im lặng)
  dùng chung `install_dir::remove_client_files`: chỉ xóa thư mục phiên bản ghi trong `installed.json`, `installed.json`, `downloads`,
  `*.staging`; thư mục trống thì xóa luôn. Không đụng file khác trong thư mục, không đụng `%LOCALAPPDATA%\AGVS` (kết quả chưa gửi,
  phiên Unity) và Credential Manager. `installed.json` hỏng → báo lỗi, không xóa gì. `--remove-client` trả 0 / 1 (Unity chạy) / 2.
- **Mở Unity (LCH-03)**: `client_launch` xin vé qua `AuthState::launch_ticket`, xóa `client-status.json` cũ rồi chạy
  `AGVS.exe --launch-ticket=… --api=<URL bản build> --lang=vi [--exercise=<uuid>]`. Mô phỏng đang chạy thì `client_launch` đưa
  cửa sổ của nó lên (`simulator::focus`, LCH-09) và trả pid, kèm `exerciseId` thì vẫn báo `CLIENT_ALREADY_RUNNING`; nút Trang chủ lúc
  đó là "Mô phỏng đang chạy · Mở" gọi `client_focus`. `client_status` trả tiến trình còn chạy +
  nội dung `client-status.json`; UI hỏi mỗi 2 giây (`hooks/useClientSession.ts`), Unity báo `FAILED` thì hiện theo `messageCode`.
- **Cầu nối dev cho Unity Editor (LCH-DEV)**: chỉ bản dev (`debug_assertions`) — `dev_bridge.rs` nghe `127.0.0.1:47321`,
  `GET /dev/launch-ticket` + header `X-AGVS-Editor: 1` → `{ ticket, api }` bằng phiên đang đăng nhập. Unity `GameBootstrap` trong
  Editor gọi khi Play ở Bootstrap không có vé. Đổi cổng phải sửa cả `GameBootstrap.LauncherBridgePort`. Không thêm route trả token.
- **Khay + nút X (LCH-03, BR-42; L-UI-10)**: icon khay (Mở / Thoát, tooltip theo bài đang tập). Nút X / Alt+F4 không đóng
  ngay: Rust chặn `CloseRequested` và gửi `close-requested` → `QuitGuard` hỏi **Thu nhỏ xuống khay** (`app_hide`, chạy nền)
  hay **Thoát hẳn** (`app_quit({confirmed: false})`; mô phỏng đang chạy → `SIMULATOR_RUNNING` → MSG-79). Thoát ở khay →
  `quit-requested` → MSG-79 → `app_quit({confirmed: true})` gửi WM_CLOSE, đợi Unity thoát rồi mới thoát Launcher.
  `QuitGuard` đặt ngoài `LauncherUpdateGate` để nút X hỏi được ở mọi màn. Chưa có ô "ghi nhớ lựa chọn".
  **Thông báo Windows (LCH-09)**: `notify_if_away` (lib.rs) chỉ bật khi người dùng không nhìn Launcher (ẩn / thu nhỏ / cửa sổ khác):
  cài xong bản mô phỏng; mô phỏng vừa thoát mà `client-status.json` là `FAILED` (theo `messageCode`).
- **Launcher tự cập nhật** (BR-45): `features/launcher-update` gọi `checkLauncherUpdate()` lúc khởi động, trước L-01; plugin hỏi
  `GET /launcher/update` và kiểm tra chữ ký bằng `plugins.updater.pubkey`. Bản `mandatory` phải cài xong mới đăng nhập; bản thường bỏ
  qua được một lần. Không cài khi Unity đang chạy. `npm run tauri:build` cần `TAURI_SIGNING_PRIVATE_KEY` và
  `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`; **private key không bao giờ vào repo**. Mất key thì máy đã cài không nhận bản mới nữa.
- Thêm quyền Tauri: sửa `src-tauri/capabilities/default.json`, chỉ đúng quyền cần dùng, ghi lý do trong nhật ký.

## 8. Phong cách giao diện

**Ý tưởng chung (L-UI-09, Duy chốt 13/11):** giao diện sáng "xám công nghiệp" — cửa sổ xám, khung xám nhạt bo góc,
thẻ trắng ngà bo lớn (28px), chữ Manrope đậm, hành động chính là **viên mực đen** có vòng tròn trắng chứa icon.
Hình xe và tàu bay là **ảnh tách nền render từ model Unity** của AGVS (`public/media/images/vehicles`). Logo (L-UI-10, Duy
17/11): Launcher có **logo riêng** — ô navy bo góc, chữ A trắng + mũi tên xanh, góc trong suốt
(`MEDIA.brand.launcher` = `brand/launcher-logo.png` 256 px), đặt thẳng không cần ô `bg-logo`, bo `rounded-[20%]` cho bóng khớp
góc. Logo AGVS trắng là của bản mô phỏng Unity, không dùng trong Launcher. Icon app + icon bộ cài (`src-tauri/icons`,
`bundle.windows.nsis.installerIcon`) và favicon sinh bằng `npx tauri icon` từ bản 1024 px của cùng logo (tách nền trắng ảnh Duy
gửi theo khung bo góc, bán kính ≈ 20 % cạnh).

**Hai chế độ sáng / tối** (nút trên Đăng xuất ở `IconRail`, lưu `localStorage` khoá `agvs.theme`, `useTheme`): lớp `.dark` trên
`<html>` ghi đè token ở `globals.css`; hành động chính đảo thành viên sáng chữ tối. Đổi chế độ lan ra thành vòng tròn từ nút
(View Transitions API). Không viết `bg-white` / `bg-black` cứng — dùng token (`bg-card`, `hover:bg-foreground/[0.07]`).

| Token (globals.css)                     | Giá trị                            | Dùng cho                                                       |
| --------------------------------------- | ---------------------------------- | -------------------------------------------------------------- |
| `background` / `frame` / `surface`      | `#bfc1c4` / `#d6d6d6` / `#e8e8e8`  | nền cửa sổ / khung bo góc / sân khấu Home                      |
| `foreground`, `muted-foreground`        | `#0e0f11`, `#5c5f64`               | chữ / chữ phụ                                                  |
| `card`, `secondary`, `muted`, `rail`    | `#f3f3f3`, `#e6e6e6`, `#dcdcdc`, … | thẻ, ô nhập + nút phụ, nền nhạt, viên điều hướng               |
| `primary` / `primary-foreground`        | `#0e0f11` / `#ffffff`              | **hành động chính** (viên đen) — mỗi màn tối đa 1              |
| `brand` / `brand-strong`                | `#93a9bd` / `#6f889f`              | xanh thép — thẻ Bài được giao                                  |
| `gold`                                  | `#f7dd82`                          | chữ bản cập nhật / tiến độ tải trên nút đen                    |
| `ok`, `warn`, `destructive` (+ `-soft`) | xanh lá / nâu cam / đỏ             | viên trạng thái: chữ đậm trên nền `-soft` (`StatusPill`)       |
| `stage-fg`, `stage-sub`, `stage-chip`   | đổi theo `data-cond`               | chữ + chip trên sân khấu Home theo ngày / đêm / mưa / sương mù |

- Cửa sổ **không viền** (`decorations: false`): mọi màn bọc trong `WindowFrame` (TitleBar 34px + khung bo góc).
- Sau đăng nhập: `IconRail` trái (96px: logo Launcher + viên sáng chứa nút; chấm đen **trượt** tới mục đang chọn)
  - nội dung. Thanh điều hướng chỉ có mục của Launcher (Trang chủ, Hồ sơ, Hướng dẫn, Cài đặt, Đăng xuất).
- Hồ sơ (P-01, LCH-PROFILE) là trang trong khung như Cài đặt / Hướng dẫn (thẻ tài khoản, Đổi mật khẩu, Bảo mật + Đăng xuất); form dùng chung
  `PasswordChangeForm`. Tài khoản `mustChangePassword` vào màn riêng `/change-password` ngoài khung, không vào được Trang chủ.
- Home: đầu trang (tên hệ thống, ô lọc bài, chuông thông báo, thẻ người dùng) · sân khấu `HeroStage` (slide bài được
  giao tự chuyển 8 giây, xe lăn vào/ra, nền đổi theo điều kiện xem trước) · cột phải `AssignmentsPanel` + `SystemPanel`.
  Nút chính ở chân sân khấu (`LaunchControl`) là **một nút** đổi vai: chưa cài → Tải · có bản mới (tùy chọn hay bắt buộc)
  → Cập nhật · đang tải / xác minh / cài → tiến độ · lỗi → Thử lại · đã mới nhất → Vào mô phỏng.
- Chữ: Manrope 400–800; JetBrains Mono chỉ cho số phiên bản, mã. Tiêu đề lớn `font-extrabold` giãn chữ âm.
- Icon tiện ích dùng lucide (nét 1.8); icon nghiệp vụ AGVS vẽ riêng trong `AgvsIcons.tsx`.
- Chuyển động: keyframe dùng chung ở `globals.css` (`rise`, `float`, `stage-in/out`, `roll-in`, `shimmer`, `rain-fall` + `rain-near` (lớp `.rain-layer`),
  `fog-drift`, `twinkle`, `ping-soft`, `ring-out`, `bell-ring`), gọi bằng `animate-[tên_thời-gian_easing_delay_both]`,
  vào màn so le 80–150ms. Easing `ease-out-expo` cho trượt, `ease-spring` cho nảy. Tôn trọng `prefers-reduced-motion`.
- Truy cập: mọi nút chỉ có icon phải có `aria-label` + tooltip; lỗi form `role="alert"` gắn `aria-describedby`;
  trạng thái không chỉ báo bằng màu (luôn kèm chữ).
- Giọng văn: câu ngắn, theo góc nhìn học viên ("Vào mô phỏng", không "Launch"). Lỗi nói chuyện gì xảy ra + làm gì tiếp.

## 9. Git

Nhánh (`main` / `develop` / `feature`), commit, push, PR, phát hành: xem
**[`02_GIT_WORKFLOW.md`](./02_GIT_WORKFLOW.md)** — bắt buộc đọc.

## 10. Checklist trước khi báo xong

- [ ] Đang ở nhánh `feature/`/`fix/` tách từ `develop`; PR nhắm vào `develop` (không phải `main`)
- [ ] `npm run lint` 0 lỗi 0 warning · `npm run build` qua
- [ ] Xem bằng `npm run dev` ở cửa sổ 1280×800 và 1100×700 (kích thước nhỏ nhất); đủ trạng thái đang tải / lỗi / có
      dữ liệu
- [ ] Nếu đụng `src-tauri/`: `npm run tauri:dev` chạy được (máy có Rust)
- [ ] Không màu/route/URL/đường dẫn ảnh hardcode
- [ ] Đã cập nhật `03_PROGRESS.md` (và `Agent-Rules/` nếu đổi quy ước)
