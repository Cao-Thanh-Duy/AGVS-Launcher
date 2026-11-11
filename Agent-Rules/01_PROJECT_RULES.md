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

| Việc (theo SRS v7.0)                                                        | Trạng thái                                                       |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| L-01 Đăng nhập: 3 vai trò, ô Ghi nhớ, lỗi theo mã, bắt đổi mật khẩu         | UI cũ (chỉ Trainee) → sửa ở L-UI-01                              |
| L-02 Trang chủ: người dùng + vai trò, phiên bản, cập nhật, Launch, bài giao | UI cũ (dashboard giả) → làm lại L-UI-02                          |
| P-01 Hồ sơ + đổi mật khẩu (kể cả bắt buộc lần đầu)                          | Đã nối API trong LCH-01                                          |
| Kiểm tra / tải bản mô phỏng, đối chiếu SHA-256, bản bắt buộc khoá Launch    | Chưa (1.10, CB-3.2)                                              |
| Mở Unity bằng **vé dùng một lần**, Launcher **luôn mở** + trạng thái + khay | Chưa (1.10, CB-3.2, L-UI-04, L-UI-05)                            |
| Bài được giao / Kết quả / Thư viện xe 360° trên thanh bên                   | **Không thuộc Launcher** (Unity S-04, S-07, S-03) → ẩn ở L-UI-06 |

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
| Font          | Be Vietnam Pro, JetBrains Mono — self-host `@fontsource`                | Không dùng CDN (app phải chạy offline)                          |
| Tự cập nhật   | `tauri-plugin-updater`, `tauri-plugin-process`                          | Launcher tự cập nhật từ gói ký (BR-45)                          |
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
│  ├─ ui/                  # shadcn/ui: button, input, card, badge, avatar, tooltip, checkbox, label, skeleton
│  └─ layout/              # TitleBar (thanh tiêu đề tự vẽ), IconRail (thanh icon dọc)
├─ features/<name>/        # MỖI tính năng một thư mục, tự chứa
│  ├─ api/                 #   hàm gọi API + hook React Query (<name>Api.ts)
│  ├─ components/          #   component chỉ feature này dùng
│  ├─ hooks/               #   context/hook riêng feature
│  ├─ pages/               #   component gắn vào route
│  ├─ types/               #   type riêng feature
│  └─ index.ts             #   PUBLIC API — nơi khác chỉ import từ đây
├─ shared/
│  ├─ components/          # component dùng ≥ 2 feature (ComingSoon)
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
- Home vẫn lấy dữ liệu xem trước từ `homeApi.ts`. Đăng nhập, kiểm tra phiên, đổi mật khẩu và đăng xuất
  dùng `authApi.ts` gọi command Rust. Bản chạy bằng Vite trong trình duyệt dùng để xem giao diện.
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
- **Launcher tự cập nhật** (BR-45): `features/launcher-update` gọi `checkLauncherUpdate()` lúc khởi động, trước L-01; plugin hỏi
  `GET /launcher/update` và kiểm tra chữ ký bằng `plugins.updater.pubkey`. Bản `mandatory` phải cài xong mới đăng nhập; bản thường bỏ
  qua được một lần. Không cài khi Unity đang chạy. `npm run tauri:build` cần `TAURI_SIGNING_PRIVATE_KEY` và
  `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`; **private key không bao giờ vào repo**. Mất key thì máy đã cài không nhận bản mới nữa.
- Thêm quyền Tauri: sửa `src-tauri/capabilities/default.json`, chỉ đúng quyền cần dùng, ghi lý do trong nhật ký.

## 8. Phong cách giao diện

**Ý tưởng chung:** launcher kiểu game — cửa sổ tối, ảnh sân đỗ thật làm nền lớn bo góc, chữ trắng to, viên kính
mờ, **một** màu nhấn cam cháy giống AGVS_Web.

| Token (globals.css)              | Giá trị                 | Dùng cho                                                   |
| -------------------------------- | ----------------------- | ---------------------------------------------------------- |
| `background` / `foreground`      | `#0a0b0d` / `#f2f1ee`   | nền cửa sổ / chữ                                           |
| `card`, `secondary`, `muted`     | `#121418`, `#1b1e24`, … | thẻ, nút phụ, nền nhạt                                     |
| `primary` / `primary-foreground` | `#f2f1ee` / `#0a0a0a`   | **hành động chính** (nút trắng chữ mực) — mỗi màn tối đa 1 |
| `brand` / `brand-strong`         | `#cf8047` / `#b15f2c`   | logo, điểm số, mục đang chọn, cột hôm nay                  |
| `ok` / `warn` / `destructive`    | xanh lá / vàng / đỏ     | trạng thái (máy chủ, cập nhật, đạt/không đạt, lỗi)         |
| `border`, `input`, `ring`        | trắng 8% / 12%, `brand` | viền, ô nhập, focus                                        |
| `rail`                           | `#0e1013`               | thanh icon dọc                                             |

- Cửa sổ **không viền** (`decorations: false`): luôn có `TitleBar` (vùng kéo + thu nhỏ/phóng to/đóng) ở mỗi màn.
- Bố cục sau đăng nhập: `IconRail` trái (84px) + nội dung trong khung ảnh bo `2rem`, chừa 40px trên cho thanh tiêu
  đề. Thẻ dùng `Card` (kính tối, bo `rounded-3xl`), tiêu đề thẻ chữ hoa nhỏ giãn chữ.
- Chữ: Be Vietnam Pro; JetBrains Mono chỉ cho số phiên bản, mã. Tiêu đề lớn được viết HOA (tên bài ở Home).
- Ảnh: ảnh thật trong `public/media` (có ghi nguồn), làm tối bằng gradient để chữ đọc được. Icon nghiệp vụ AGVS vẽ
  riêng trong `AgvsIcons.tsx` (nét 1.8, khung 24); icon tiện ích dùng lucide.
- Chuyển động: vào màn trượt + hiện dần (`animate-in` của tw-animate-css, có delay so le), ảnh nền zoom chậm
  (`kenburns`). Tôn trọng `prefers-reduced-motion` (đã chặn trong globals.css).
- Truy cập: mọi nút chỉ có icon phải có `aria-label` + tooltip; lỗi form `role="alert"` gắn `aria-describedby`;
  trạng thái không chỉ báo bằng màu (kèm chữ hoặc `sr-only`).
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
