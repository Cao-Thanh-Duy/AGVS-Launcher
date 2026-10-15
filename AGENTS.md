# AGENTS.md — Quy tắc & kiến trúc AGVS-Launcher

> File này dành cho **AI Agent (Claude Code, Cursor, Copilot, Codex…) và thành viên nhóm**. Đọc HẾT trước khi viết
> dòng code đầu tiên. Đi kèm với [`PROGRESS.md`](./PROGRESS.md) (tiến độ + quyết định gần nhất).
> Repo anh em: AGVS-Web (`https://github.com/Cao-Thanh-Duy/AGVS-Web`) — cùng quy ước code, cùng bộ nhận diện.

## 0. Quy trình bắt buộc cho Agent

1. Đọc `AGENTS.md` (file này) → đọc `PROGRESS.md` (mục "Đang mở" + 3 mục nhật ký gần nhất).
2. Làm task theo đúng ID trên GitHub Project (ví dụ `CB-3.1`, `2.3`). Không làm lan sang task khác.
3. Trước khi báo xong: `npm run lint` · `npm run build` sạch; xem giao diện bằng `npm run dev` (trình duyệt) và, nếu
   máy có Rust, `npm run tauri:dev` (cửa sổ thật).
4. **Cập nhật `PROGRESS.md`**: thêm 1 mục nhật ký lên ĐẦU phần Nhật ký, sửa bảng trạng thái.
5. Đổi quy ước/kiến trúc/thư viện/token giao diện → **sửa luôn file này trong cùng commit**, ghi "Ảnh hưởng
   AGENTS.md: …" trong nhật ký.
6. Không tự ý đổi hợp đồng API. Thiếu field/endpoint → ghi vào `PROGRESS.md` mục "Cần chốt với Backend".

## 1. Bối cảnh

AGVS (Airport Ground Vehicle Simulation System) — mô phỏng đào tạo xe **BLISS-FOX F16D** (kéo đẩy tàu bay dùng
towbar) và **BLISS-FOX F4D** (xe đầu kéo). 5 sản phẩm: Unity client · **Launcher (repo này)** · Web · Backend
ASP.NET Core · CSDL.

Launcher là **cửa vào duy nhất của học viên (Trainee)**:

| Việc                                                    | Trạng thái           |
| ------------------------------------------------------- | -------------------- |
| Đăng nhập (chỉ Trainee; Instructor/Admin dùng Portal)   | UI xong (CB-3.1)     |
| Trang chủ: bài tiếp theo, hoạt động tuần, kết quả       | UI xong, dữ liệu giả |
| Tự kiểm tra & tải bản mô phỏng Unity mới, đối chiếu SHA | Chưa                 |
| Mở Unity kèm phiên đăng nhập (không bắt đăng nhập lại)  | Chưa                 |
| Bài được giao, Kết quả, Thư viện xe 360°, Cài đặt       | Chưa (màn chờ)       |

## 2. Công nghệ

| Mảng          | Dùng                                                                    | Ghi chú                                                         |
| ------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------- |
| Desktop shell | **Tauri v2** (Rust, WebView2 trên Windows)                              | `src-tauri/`; cần Rust + MSVC Build Tools để chạy/đóng gói      |
| Build web     | Vite 8, TypeScript 5.9 `strict` + `noUncheckedIndexedAccess`            | Node ≥ 22; dev server cổng **1420** (cố định cho Tauri)         |
| UI            | React 19                                                                |                                                                 |
| Style         | **Tailwind CSS v4** + **shadcn/ui** (Radix, `class-variance-authority`) | Token ở `src/shared/styles/globals.css`; `components.json`      |
| Icon          | lucide-react (tiện ích) + `shared/icons/AgvsIcons.tsx` (icon nghiệp vụ) |                                                                 |
| Router        | React Router 8 — **`createHashRouter`**                                 | App chạy từ file tĩnh, không có server trả index.html           |
| Server state  | TanStack Query 5                                                        | Mọi lấy dữ liệu qua `useQuery`/`useMutation`                    |
| HTTP          | axios — instance duy nhất `src/api/client.ts`                           | Giống AGVS_Web                                                  |
| Font          | Be Vietnam Pro, JetBrains Mono — self-host `@fontsource`                | Không dùng CDN (app phải chạy offline)                          |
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

Biến môi trường: `.env.development` (trỏ Prism mock của AGVS_Web cổng 4010), `.env.production`. Ghi đè trên máy mình →
`.env.development.local`. Biến mới: khai báo ở `src/vite-env.d.ts` + `.env.example`, đọc qua
`src/shared/constants/env.ts`. **Không đặt secret vào `VITE_*`** (bị đóng gói vào app).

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
- CB-3.1: đăng nhập và Home dùng **dữ liệu giả** trong `authApi.ts` / `homeApi.ts` (ghi rõ cách thử lỗi trong file).
- Việc cần quyền hệ thống (tải file, kiểm tra SHA-256, mở Unity, lưu token an toàn) → **command Rust** trong
  `src-tauri/src/commands/`, UI gọi `invoke()`. Không lưu token trong `localStorage`.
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

Repo: `https://github.com/Cao-Thanh-Duy/AGVS-Launcher` (private). Người duy nhất được merge vào `main`:
**Cao Thành Duy**.

### 9.1 Nhánh

- `main` = bản đã duyệt. **Không ai push thẳng lên `main`** (kể cả AI Agent). `main` chỉ thay đổi qua PR do
  Cao Thành Duy merge.
- Mỗi task một nhánh, tách từ `main` mới nhất: `feature/<TASK-ID>-mo-ta-ngan` (vd `feature/CB-3.2-auto-update`).
  Sửa lỗi gấp: `fix/<TASK-ID>-mo-ta-ngan`. Tên nhánh không dấu, kebab-case.

### 9.2 Commit

- Định dạng: `<type>(<TASK-ID>): mô tả` — type ∈ feat, fix, refactor, style, docs, chore, test.
- **Tác giả commit là thành viên nhóm, dùng tài khoản GitHub của chính mình** (để GitHub hiện đúng avatar). Đặt trong
  repo: `git config user.name "<Tên>"` + `git config user.email "<id>+<username>@users.noreply.github.com"`. AI Agent
  làm hộ thì commit dưới tên người giao việc, không dùng tên AI làm tác giả.
- Pre-commit tự chạy lint-staged. Không `--no-verify`. Repo ép LF; Windows đặt `git config core.autocrlf false`.

### 9.3 Push

- Chỉ push nhánh của mình. Hook `.husky/pre-push` **chặn push lên `main`** và chạy lint + typecheck.
- Không `push --force` lên nhánh người khác dùng; cần thì `--force-with-lease` trên nhánh của mình.
- Không commit secret, `.env.*.local`, `src-tauri/target`.

### 9.4 Pull Request & merge

- PR từ nhánh task vào `main`; mô tả: đã làm gì, cách kiểm tra, ảnh chụp màn hình nếu đổi giao diện, "Ảnh hưởng
  AGENTS.md".
- **Chỉ Cao Thành Duy merge.** Merge kiểu squash.
- Nên bật Branch protection cho `main` trên GitHub — hook ở máy chỉ là lớp chặn thứ nhất.

## 10. Checklist trước khi báo xong

- [ ] `npm run lint` 0 lỗi 0 warning · `npm run build` qua
- [ ] Xem bằng `npm run dev` ở cửa sổ 1280×800 và 1100×700 (kích thước nhỏ nhất); đủ trạng thái đang tải / lỗi / có
      dữ liệu
- [ ] Nếu đụng `src-tauri/`: `npm run tauri:dev` chạy được (máy có Rust)
- [ ] Không màu/route/URL/đường dẫn ảnh hardcode
- [ ] Đã cập nhật `PROGRESS.md` (và `AGENTS.md` nếu đổi quy ước)
