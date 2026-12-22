# 03_PROGRESS.md — Tiến độ AGVS-Launcher

> Agent/thành viên: đọc mục **Đang mở** + 3 mục nhật ký mới nhất trước khi code. Xong việc thì thêm mục nhật ký
> MỚI LÊN ĐẦU (dùng mẫu cuối file) và cập nhật bảng trạng thái. Đổi quy ước → sửa file tương ứng trong `Agent-Rules/`.

## Trạng thái task Launcher

| Task          | Nội dung                                                                             | Trạng thái         | Ghi chú                                              |
| ------------- | ------------------------------------------------------------------------------------ | ------------------ | ---------------------------------------------------- |
| CB-3.1        | Code base: cấu trúc Tauri v2, cấu hình, UI Login + Home                              | ✅ Xong            | 15/10 — chỉ UI + kiến trúc, dữ liệu giả              |
| L-UI-01       | Màn đăng nhập L-01: 3 vai trò, Ghi nhớ, lỗi theo mã, chuyển P-01                     | ✅ Xong            | Đã merge vào develop (#16)                           |
| L-UI-02       | Trang chủ L-02: người dùng, phiên bản, cập nhật, mở mô phỏng                         | ✅ Xong UI         | Đã merge vào develop (#18)                           |
| L-UI-03       | P-01 hồ sơ và đổi mật khẩu                                                           | ✅ Đã nối API      | Trong LCH-01                                         |
| L-UI-04…07    | Khay, thông báo, điều hướng, rà soát                                                 | ⏳ Chưa            | giao NQLanh (#11–#14)                                |
| LCH-01        | Auth thật, Ghi nhớ, đổi mật khẩu, kết thúc phiên                                     | 🔄 Đang nghiệm thu | 6/7 đạt. AR-07 chờ Unity gửi bản ghi trước khi thoát |
| LCH-03        | Cập nhật bản mô phỏng thật, mở Unity bằng vé, trạng thái client, khay + nút X        | 🔄 Đang làm        | feature/LCH-03-client-update-launch                  |
| L-UI-09       | Giao diện Login + Home "xám công nghiệp", sáng/tối, animation, gộp LCH-01            | 🔄 Đang làm        | feature/L-UI-09-launcher-restyle                     |
| 1.10 / CB-3.2 | Nối API thật, command Rust (keyring, tải + SHA, vé + mở Unity, theo dõi tiến trình)  | 🔄 Đang làm        | Phần auth ở LCH-01                                   |
| LCH-04        | Cài đặt: xem / đổi thư mục cài bản mô phỏng; Hướng dẫn: cấu hình máy laptop + PC     | 🔄 Review          | feature/LCH-04-thu-muc-cai-cau-hinh                  |
| LCH-09        | Tải tiếp khi đứt mạng, kiểm dung lượng ổ, đưa cửa sổ mô phỏng lên, thông báo Windows | 🔄 Review          | feature/LCH-09-tai-tiep-dung-luong-cua-so            |

## Đang mở

### Hợp đồng với Backend (task 0.3 — đã chốt, contract.4; Backend đã có code auth)

- [x] Đăng nhập `POST /auth/login` (`client: "launcher"`, `rememberMe`) → `{ accessToken, expiresIn, refreshToken, user }`;
      Admin bị từ chối `AUTH_ROLE_NOT_ALLOWED`; Trainee, Instructor, Training Manager được vào.
- [x] Bản mô phỏng: `GET /client/version` (version, mandatory, downloadUrl, sha256, sizeBytes, releaseNotes, releasedAt).
- [x] Vé mở Unity: `POST /auth/launch-ticket` → `{ ticket, expiresAt }`.
- [ ] Danh sách bài được giao trên L-02 (tối đa 3 bài gần hạn: tên, xe, mã kịch bản, tàu bay, lớp, hạn — L-UI-09):
      lấy từ `GET /client/exercises` (`assigned`); cần chốt có trả `vehicle`, `scenarioCode`, `aircraft` không.
- [ ] Số bài được giao đang mở cho L-02: lấy từ `GET /client/exercises` (`assigned`) — dữ liệu Home dạng dashboard cũ
      (phút tập, điểm TB, kịch bản gần đây) **bỏ** theo SRS.

### Việc kỹ thuật còn treo

- [x] Launcher tự cập nhật: `tauri.conf.json` + `.env.production` trỏ `agvs-api.hisoft.vn` (LCH-05, 21/11). [ ] Còn ký bản phát hành bằng khóa của Duy.
- [x] Máy dev của Duy đã có Rust 1.100 (13/11): `src-tauri/` compile được, `tauri:build` ra bộ cài NSIS.
- [x] Lưu phiên đăng nhập bằng Windows Credential Manager khi Ghi nhớ, khôi phục bằng refresh xoay vòng (LCH-01).
- [ ] Chạy lại AR-07 sau khi Unity gửi bản ghi `ABORTED` trước khi tiến trình thoát. Xem nhật ký 12/11.
- [x] Nút "Vào mô phỏng": `client_launch` xin vé, mở Unity, theo dõi tiến trình, đọc file trạng thái, đóng lịch sự (LCH-03).
- [x] Cập nhật bản mô phỏng: tải + SHA-256 + tiến độ (LCH-03), tải tiếp khi đứt mạng + kiểm dung lượng ổ (LCH-09).
- [ ] Bundle JS ~520 KB (React + Radix + Router + Query). Khi thêm màn mới: lazy-load route.
- [ ] Ảnh nền là footage Pexels; có ảnh chụp từ Unity thì thay trong `public/media` (giữ tên file).

## Nhật ký (mới nhất ở trên)

### 2026-12-22 · LCH-VERSION · Launcher 1.0.2

**Đã làm** (nhánh `chore/LCH-VERSION-1.0.2`; Duy 22/12): nâng 1.0.1 → 1.0.2 để phát hành phần chạy thử từ Web hỏi đăng xuất khi khác tài khoản (#67).
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-22 · LCH-CHAY-THU-TAI-KHOAN · Chạy thử từ Web: khác tài khoản thì hỏi đăng xuất

**Đã làm** (Duy 22/12): `deep_link.rs` đọc thêm `user`; `TestRunNotice` chuyển vào trong `AuthProvider`: Launcher đang ở tài khoản khác hoặc vai trò Học viên thì hỏi đăng xuất, chưa đăng nhập thì mời đăng nhập; yêu cầu được giữ, đăng nhập xong hỏi mở mô phỏng tiếp. Mô phỏng đang chạy vẫn hỏi MSG-79.
**Kiểm tra**: typecheck, lint, `cargo check` sạch; chạy giao diện với Tauri giả: khác tài khoản, Học viên, chưa đăng nhập, đúng tài khoản, mô phỏng đang chạy.
**Còn lại**: chưa thử với Launcher cài thật; cần nâng phiên bản và ký bản phát hành.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-09 · LCH-VERSION · Launcher 1.0.0

**Đã làm** (nhánh `chore/LCH-VERSION-1.0.0`; Duy 09/12: tải / cài / cập nhật đã hoàn thiện, lên 1.0.0): nâng phiên bản 0.2.5 → 1.0.0 (`package.json`, `tauri.conf.json`, `Cargo.toml`, lock). Bản 0.2.5 không phát hành; máy đang cài 0.2.4 cập nhật thẳng lên 1.0.0.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-09 · LCH-UI · Viên "Có bản mới" không đè tiêu đề Bản mô phỏng, Launcher 0.2.5

**Đã làm** (nhánh `fix/LCH-UI-vien-ban-moi`; Duy 09/12, ảnh: viên "Có bản 1.0.20" đè chữ "Bản mô phỏng" và nút kiểm tra): `SystemPanel` — viên chỉ ghi "Có bản mới", số bản mới ở dòng phụ "1.0.18 → 1.0.20" (chữ màu cảnh báo); dòng `Row` cho tiêu đề co lại (`truncate`), nút kiểm tra và viên không co (`shrink-0`) nên không còn chồng nhau. Nâng phiên bản 0.2.5 để máy đang cài 0.2.4 tự cập nhật.
**Kiểm tra**: lint, typecheck sạch. **Chưa kiểm** bằng mắt trên app desktop.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-12-09 · LCH-KET-TRANG-THAI · Trang chủ không còn kẹt "Đang kiểm tra" / "Đang cài đặt"

**Đã làm** (nhánh `fix/LCH-KET-TRANG-THAI`; Duy 09/12: kẹt khá lâu, phải thoát vào lại mới hết) — `useClientUpdate`:

- "Đang kiểm tra": trước chỉ tắt khi dữ liệu trang chủ đổi tham chiếu; React Query giữ nguyên tham chiếu khi dữ liệu không đổi (structural sharing) và lỗi mạng không trả dữ liệu mới → quay mãi. Nay `checkForUpdates` gọi `refetchQueries` rồi tắt khi lượt hỏi xong (cả khi lỗi), hiện tối thiểu 600 ms; đang kiểm tra thì bấm lại không chạy thêm.
- "Đang cài đặt": sự kiện `client-install-progress` tới muộn sau khi `client_install` trả về bật lại trạng thái đang cài mà không ai tắt. Nay chỉ nhận sự kiện khi đang có lượt cài (`installing` ref).
  **Kiểm tra**: lint, typecheck sạch. **Chưa kiểm** trên app desktop.
  **Ảnh hưởng Agent-Rules**: 03.

### 2026-12-06 · DOC · Nhánh mặc định GitHub là main

**Đã làm** (Duy 06/12): nhánh mặc định của repo trên GitHub đổi từ `develop` sang `main` (bản demo). 02 §4: PR task vẫn base `develop` — GitHub chọn sẵn `main` nên phải đổi base (`gh pr create --base develop`); 02 §6: nhánh mặc định là `main`. Đã xoá trên GitHub các nhánh task đã merge.
**Ảnh hưởng Agent-Rules**: 02, 03.

### 2026-12-06 · LCH-VERSION · Trang chủ hiện phiên bản Launcher

**Đã làm** (nhánh `fix/LAUNCHER-hien-phien-ban`; Duy 06/12: đăng nhập vào thì không còn chỗ xem phiên bản của chính Launcher): thẻ trạng thái Trang chủ (`SystemPanel`) thêm dòng "Launcher · v0.2.3" (`env.appVersion`, lấy từ `package.json`); dòng "Phiên bản" của bản mô phỏng đổi tên "Bản mô phỏng" cho khỏi nhầm.
**Kiểm tra**: lint, typecheck, prettier sạch. **Chưa kiểm**: xem trên app desktop ở 1280 × 800 và 1100 × 700 (thẻ Phương tiện / Bài được giao phía trên thấp đi khoảng 57 px).
**Ảnh hưởng Agent-Rules**: 03.
**Phát hành**: nâng 0.2.4 (nhánh `chore/LCH-VERSION-0.2.4`) để máy đang cài 0.2.3 tự cập nhật.

### 2026-12-04 · LCH-RAIN · Hiệu ứng mưa ở màn đăng nhập và Trang chủ, Launcher 0.2.3

**Đã làm** (nhánh `fix/LCH-RAIN-hieu-ung-mua`; Duy 04/12: sửa hiệu ứng mưa, ô tên đăng nhập còn hiện AGVS.CT-Duy): `.rain-layer` vẽ lại thành hạt nước mảnh rơi chéo, 2 tầng xa / gần (`rain-fall`, `rain-near`, mỗi vòng trôi đúng 2 ô nền nên lặp không giật), mép trên mờ dần; màu hạt theo biến `--rain-drop`. Trước đây Trang chủ là các vệt sọc đều, còn L-01 chọn Mưa chỉ đổi sắc ảnh, không có hạt mưa. L-01 thêm lớp mưa trước tàu bay (nền sáng hạt xám, nền tối hạt sáng). Nâng phiên bản 0.2.3 để phát hành cùng sửa gợi ý tên đăng nhập (LCH-LOGIN, bản 0.2.2 đang cài chưa có).
**Kiểm tra**: lint, typecheck, build, prettier sạch; Edge headless 1280 × 800 L-01 chọn Mưa ở chế độ sáng và tối.
**Chưa kiểm**: mưa trên sân khấu Trang chủ bằng mắt (dùng chung lớp CSS); bản 0.2.3 ký và phát hành (cần khóa của Duy).
**Ảnh hưởng Agent-Rules**: 01 §8 (keyframe); 03.

### 2026-11-27 · LCH-LOGIN · Ô tên đăng nhập không lấy tài khoản thật làm ví dụ

**Đã làm** (nhánh `fix/LCH-LOGIN-an-ten-mau`; Duy 27/11: gợi ý "vd. AGVS.CT-Duy" lộ tài khoản): ô Tên đăng nhập ở L-01 gợi ý "Nhập tên đăng nhập".
**Kiểm tra**: typecheck, lint sạch.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-27 · LCH-10 · Tự phát hiện bản mô phỏng mới, Launcher 0.2.2

**Đã làm** (nhánh `feature/LCH-10-tu-kiem-tra-ban-moi`; Duy 27/11: bạn bè phải thoát Launcher vào lại mới thấy nút Cập nhật): Trang chủ tự hỏi `/client/version` 2 phút một lần (kể cả khi Launcher ẩn ở khay) và khi cửa sổ lấy lại focus, nên nút chính tự đổi thành Cập nhật (bản `mandatory` thì khoá Vào mô phỏng). Thấy bản khác bản trên máy thì bật thông báo Windows một lần mỗi phiên bản (command `app_notify_update`, chỉ khi không nhìn Launcher). Nâng phiên bản 0.2.2.
**Kiểm tra**: typecheck, lint, `cargo check` sạch.
**Chưa kiểm**: chạy trên app desktop với bản phát hành mới trên VPS.
**Ảnh hưởng Agent-Rules**: 01 §7 (cập nhật bản mô phỏng); 03.

### 2026-11-27 · LCH-USERNAME · Gợi ý tên đăng nhập dạng AGVS.CT-Duy

**Đã làm** (nhánh `fix/LCH-USERNAME-goi-y-ten-dang-nhap`; Backend BE-DEMO / contract.26: tên đăng nhập `AGVS.<chữ đầu họ và đệm>-<Tên>`, giữ chữ hoa, đăng nhập không phân biệt hoa thường): ô Tên đăng nhập ở L-01 gợi ý "vd. AGVS.CT-Duy". Launcher gửi tên như người dùng gõ, không cần đổi logic.
**Kiểm tra**: `npm run lint` sạch.
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-27 · LCH-PROFILE · Hồ sơ là trang trong khung chính

**Đã làm** (nhánh `feature/LCH-PROFILE-trang-ho-so`; Duy 27/11: profile nên có một trang cho chuyên nghiệp thay vì hiện panel)

- `/profile` (`ProfilePage`) nằm trong `AppShell` như Cài đặt, Hướng dẫn: thẻ tài khoản (đầu thẻ đen có chữ viết tắt, họ tên, tên đăng nhập, vai trò; họ tên / tên đăng nhập / email chỉ xem), thẻ Đổi mật khẩu, thẻ Bảo mật và phiên đăng nhập (một phiên Launcher, Ghi nhớ, khoá 15 phút, quên mật khẩu) kèm nút Đăng xuất.
- Form đổi mật khẩu tách thành `components/PasswordChangeForm` (giữ kiểm BR-05, MSG-06 / MSG-24 / MSG-01 / MSG-19 / MSG-09), hai ô mật khẩu mới xếp cạnh nhau.
- Bắt đổi mật khẩu lần đầu chuyển sang route riêng `ROUTES.passwordChange` = `/change-password` (`PasswordChangeRequiredPage`, ngoài khung, chỉ đổi mật khẩu hoặc Đăng xuất, đổi xong về Trang chủ); `LoginPage` và `AppShell` chuyển tới đây khi `mustChangePassword`.

**Kiểm tra**: `npm run lint`, `npm run build` sạch. Trình duyệt 1280 × 800 và 1100 × 700 (tạm cho phiên giả, đã trả lại): trang Hồ sơ, báo MSG-06 khi nhập lại không khớp.
**Chưa kiểm**: đổi mật khẩu thật và màn bắt đổi mật khẩu trên app desktop (cần tài khoản `mustChangePassword`).
**Ảnh hưởng Agent-Rules**: 01 §1, §8; 03.

### 2026-11-25 · LCH-09 · Tải tiếp khi đứt mạng, kiểm dung lượng ổ, đưa cửa sổ mô phỏng lên, thông báo Windows

**Đã làm** (nhánh `feature/LCH-09-tai-tiep-dung-luong-cua-so`; Duy 25/11 sau khi rà Launcher theo SRS 3.8)

- **Tải tiếp (SRS 3.8.1, MSG-05)**: đứt mạng không xóa file dở nữa; `download` đọc lại phần đã có để tính tiếp SHA-256 rồi xin phần
  còn lại bằng `Range` (Backend `/downloads` trả 206), tự thử 4 lần (chờ 2 / 4 / 6 giây), hết lượt thì báo "Bấm Thử lại để tải tiếp từ
  chỗ dừng". Máy chủ trả 200 (không nhận Range) thì tải lại từ đầu. Tên file dở gắn 12 ký tự đầu của SHA (gói đăng lại cùng số phiên
  bản không nối nhầm); file dở khác trong `downloads` bị dọn. Người dùng hủy / sai SHA / gói lớn hơn bản phát hành → xóa file dở như cũ.
- **Dung lượng ổ (MSG-22)**: trước khi tải kiểm chỗ trống (phần còn tải + cỡ gói cho giải nén + 200 MB), trước khi giải nén kiểm theo
  tổng cỡ file trong zip → `CLIENT_DISK_FULL` "cần khoảng X GB, còn Y GB" (trước đây tải gần hết mới báo lỗi ghi file). Lỗi ghi file
  giữa chừng thì giữ phần đã tải.
- **Mô phỏng đang chạy (SRS 3.8.2)**: `client_launch` đưa cửa sổ `AGVS.exe` lên (bỏ thu nhỏ) thay vì báo lỗi; nút Trang chủ thành
  "Mô phỏng đang chạy · Mở" bấm được (`client_focus`). Mở từ Web kèm bài nháp vẫn báo `CLIENT_ALREADY_RUNNING` (hộp Chạy thử nhắc vào
  Bài nháp bấm Tải lại) sau khi đưa cửa sổ lên.
- **Thông báo Windows** (`tauri-plugin-notification`, chỉ khi người dùng không nhìn Launcher): cài xong bản mô phỏng; mô phỏng thoát với
  `client-status.json` FAILED (MSG-21 / MSG-23 / MSG-80 / mã khác).
- Bỏ 3 route "Sắp có" không có trên thanh điều hướng (`/assignments`, `/results`, `/vehicles` — thuộc Unity) và `ComingSoon`.
- Lỗi Duy báo "thu xuống thanh tác vụ, bấm ứng dụng lại mở thêm một bản": chạy bản đang cài (build 23/11 23:49, đã có
  `tauri-plugin-single-instance` của LCH-07) hai lần, kể cả khi cửa sổ đang ẩn ở khay → chỉ một tiến trình, cửa sổ cũ hiện lên. Chưa
  tái hiện được nên chưa sửa — cần biết cách mở (lối tắt nào, bản dev hay bản cài).

**Kiểm tra**: `npm run lint`, `npm run build`, `cargo clippy --all-targets` sạch; `cargo test --lib` 5/5.
**Chưa kiểm**: tải tiếp / ổ đầy / đưa cửa sổ lên / thông báo trên app desktop thật (cần bản phát hành Simulation Client trên VPS).
AR-07 vẫn chờ Unity gửi bản ghi ABORTED trước khi thoát.
**Ảnh hưởng Agent-Rules**: 01 §1, §2 (tauri-plugin-notification), §4, §7; 03.

### 2026-11-25 · LCH-08 · Chạy thử từ Web mở thẳng bài nháp trong mô phỏng

**Đã làm** (nhánh `feature/LCH-08-chay-thu-mo-thang-bai`; Duy 25/11, test luồng Web → Launcher → Unity): hộp "Chạy thử bài từ Web
Portal" (`app/TestRunNotice`) có nút **Mở trong mô phỏng** gọi `client_launch` kèm `exerciseId` của deep link → Unity chạy với
`--exercise=<id phiên bản>`. Unity (nhánh `/main/develop/FIX-test-run-s06-giai-doan`) lần đầu vào Main Menu mở thẳng chi tiết bài
nháp đó. Lỗi báo theo mã: chưa đăng nhập (`AUTH_REQUIRED`), mô phỏng đang mở (`CLIENT_ALREADY_RUNNING` → vào Bài nháp bấm Tải lại),
chưa cài bản mô phỏng (`CLIENT_NOT_INSTALLED`).
**Quyết định**: vẫn hỏi trước khi mở (không tự mở Unity khi trình duyệt gọi đường dẫn) — người dùng có thể chưa đăng nhập hoặc đang
tập dở. Unity đang chạy thì không mở lại (BR-03 một phiên).
**Kiểm tra**: `npm run lint`, `npm run typecheck` sạch.
**Chưa kiểm**: bấm trên app desktop thật với Unity build có thay đổi mới (cần build Unity từ nhánh trên).
**Ảnh hưởng Agent-Rules**: 01 §7 (mở từ Web); 03.

### 2026-11-23 · LCH-07 · Mở Launcher từ Web Portal (Chạy thử)

**Đã làm** (nhánh `feature/LCH-07-mo-tu-web`; Duy 23/11: dưới nút Nộp duyệt ở Web thêm nút Chạy thử mở Launcher)

- `tauri-plugin-deep-link` + `tauri-plugin-single-instance` (tính năng deep-link): scheme `agvs-launcher://` đăng ký khi cài,
  Launcher chỉ một tiến trình. `src-tauri/src/deep_link.rs`: nhận `agvs-launcher://test-run?exercise=<uuid>`, đưa cửa sổ lên, gửi
  `test-run-requested`, giữ yêu cầu chờ cho lần mở mới (`deep_link_take`).
- `app/TestRunNotice`: hộp hướng dẫn "Chạy thử bài từ Web Portal" (đăng nhập, Vào mô phỏng, mục Chạy thử).

**Quyết định**: chưa tự mở Unity / tự chọn bài: Unity đọc `--exercise` nhưng chưa dùng, và mở mô phỏng vẫn cần người dùng đăng nhập +
bấm Vào mô phỏng. Phía Web (AGVS-Web `feature/WEB-PORTAL-V2-chinh-sua`) nhắc tải Launcher vì trình duyệt không báo đường dẫn có mở được app.
**Kiểm tra**: `cargo clippy --all-targets` sạch, `npm run lint`, `npm run typecheck` sạch.
**Chưa kiểm**: bấm nút trên Web với Launcher đã cài (cần bản cài mới để NSIS đăng ký scheme), mở khi Launcher đang chạy / chưa chạy.
**Ảnh hưởng Agent-Rules**: 01 §2 (thư viện), §7 (mở từ Web); 03.

### 2026-11-21 · LCH-06 · Gỡ bản mô phỏng

**Đã làm** (nhánh `feature/LCH-06-go-ban-mo-phong`; Duy 21/11: Launcher chưa cho gỡ bản mô phỏng)

- Cài đặt ▸ thẻ Thư mục cài: nút **Gỡ bản mô phỏng** (chữ đỏ, chỉ hiện khi đã cài) → khung xác nhận đỏ "Gỡ bản mô phỏng 1.0.0 và giải phóng 1,2 GB?" (không hoàn tác được; đăng nhập đã ghi nhớ và kết quả chưa gửi không bị xóa) → "Đã gỡ… Muốn tập lại thì vào Trang chủ bấm Tải"; Trang chủ đọc lại, nút chính thành Tải.
- Rust `install_dir.rs`: `client_uninstall` (chặn khi Unity đang chạy / đang tải cài), `remove_client_files` (chỉ xóa thư mục phiên bản trong `installed.json`, `installed.json`, `downloads`, `*.staging`; thư mục trống thì xóa luôn; `installed.json` hỏng thì dừng, không xóa gì), `remove_client_cli` cho cờ `--remove-client` (`main.rs`, không mở cửa sổ).
- Gỡ Launcher bằng Windows: hook NSIS `src-tauri/windows/hooks.nsh` (`bundle.windows.nsis.installerHooks`) hỏi "Xóa luôn bản mô phỏng AGVS đã tải về máy này?" → Có thì chạy `agvs-launcher.exe --remove-client`; mô phỏng đang chạy / lỗi thì báo để xóa tay. Không hỏi khi Launcher tự cập nhật (`/UPDATE`) hay gỡ im lặng.

**Quyết định**: bộ gỡ gọi chính Launcher xóa vì chỉ Launcher biết thư mục cài người dùng đã chọn (LCH-04). Mặc định của câu hỏi là Không (giữ lại, cài lại Launcher không phải tải lại).
**Kiểm tra**: lint, build, `cargo clippy --all-targets` sạch; `cargo test --lib install_dir` 5/5 (thêm: chỉ xóa file của Launcher, giữ file khác trong thư mục chung, `installed.json` hỏng không xóa gì). `npx tauri build` (tắt gói tự cập nhật) biên dịch được hook NSIS. Bản release `agvs-launcher.exe --remove-client` với `LOCALAPPDATA` trỏ thư mục tạm: hợp lệ → xóa sạch `Client`, giữ `outbox`, mã 0; `installed.json` hỏng → mã 2, không xóa gì. Trình duyệt 1100 × 700 (tạm phiên giả + mở khóa nút, đã trả lại): khung xác nhận, trạng thái sau khi gỡ.
**Chưa kiểm**: gỡ trên app desktop thật; chạy bộ gỡ Launcher (Windows ▸ Apps) để thấy câu hỏi.
**Ảnh hưởng Agent-Rules**: 01 §7 (gỡ bản mô phỏng); 03.

### 2026-11-21 · LCH-05 · Tự cập nhật và bản phát hành trỏ VPS

**Đã làm** (nhánh `fix/LCH-05-cap-nhat-launcher-vps`): `tauri.conf.json` — `plugins.updater.endpoints` và CSP `connect-src` đổi `agvs.example.com` → `agvs-api.hisoft.vn`; `.env.production` — `VITE_API_URL=https://agvs-api.hisoft.vn/api/v1`. Trước đây bản phát hành không bao giờ hỏi được bản Launcher mới, và build release phải đặt `VITE_API_URL` bằng tay.
**Kiểm tra**: `GET https://agvs-api.hisoft.vn/api/v1/launcher/update` trả 204 (chưa có bản Launcher mới). `npx tauri build --config '{"bundle":{"createUpdaterArtifacts":false}}'` (máy không có khóa ký) ra bộ cài NSIS. Bản mô phỏng Unity `/main/develop` cs:445 build lại, chép vào `%LOCALAPPDATA%\AGVS\Client\1.0.0\AGVS-Simulator` để Duy thử.
**Chưa kiểm**: Launcher tự cập nhật thật (cần phát hành một bản Launcher có ký lên VPS).
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-21 · LCH-04 · Chọn thư mục cài bản mô phỏng, hướng dẫn cấu hình máy

**Đã làm** (nhánh `feature/LCH-04-thu-muc-cai-cau-hinh`; Duy 21/11: hoàn thiện Launcher — xem và chọn đường dẫn cài đặt, thêm mục hướng dẫn đề xuất cấu hình máy tối thiểu tới khuyến nghị cho laptop và PC)

- **Cài đặt** (`features/settings`, thay màn chờ): thẻ "Thư mục cài bản mô phỏng" — đường dẫn đang cài, bản đang cài, dung lượng, chỗ trống trên ổ (dưới 5 GB thì cảnh báo "sắp đầy"); nút **Đổi thư mục…** (hộp chọn thư mục của Windows → hiện đường dẫn mới + bản sẽ được chuyển sang, bấm Chuyển sang đây / Hủy), **Mở thư mục** (File Explorer), **Về mặc định** (khi đang dùng thư mục tự chọn). Lỗi hiện theo câu Rust trả (Unity đang chạy, đang cập nhật, không có quyền ghi, ổ đầy).
- Rust `commands/install_dir.rs`: `client_install_dir`, `client_open_install_dir`, `client_pick_install_dir`, `client_set_install_dir`; `client.rs` đọc thư mục qua `install_dir::client_dir()`. Lựa chọn lưu ở `%LOCALAPPDATA%\AGVS\launcher-settings.json` (`clientDir`). Chọn thư mục đang có dữ liệu khác (vd. `D:\Games`) thì cài vào `D:\Games\AGVS Client`. Đổi thư mục: kiểm quyền ghi, chuyển bản đang cài (cùng ổ đổi tên, khác ổ chép rồi xóa bản cũ, lỗi giữa chừng xóa bản chép dở và giữ bản cũ), bỏ gói tải dở; chặn khi Unity đang chạy / đang tải cài, chặn thư mục nằm trong (hoặc chứa) thư mục hiện tại. Đổi xong Trang chủ đọc lại bản trên máy.
- **Hướng dẫn** (`features/help`, thay màn chờ): "Cấu hình máy đề xuất" — tab Laptop / Máy bàn (PC), hai thẻ Tối thiểu (mức đồ hoạ Thấp ~30 khung hình/giây) và Khuyến nghị (mức Cao từ 60 khung hình/giây): hệ điều hành, CPU, RAM, card đồ hoạ, ổ đĩa, màn hình, mức đồ hoạ; khối Lưu ý (laptop cắm sạc + chọn card rời, card tích hợp chưa hỗ trợ chính thức, PC cắm màn hình vào card rời, cần mạng khi đăng nhập / tải bản, đổi mức đồ hoạ trong mô phỏng, đổi thư mục cài khi ổ C đầy).
- `shared/lib/format.ts`: `formatBytes` (MB / GB).

**Quyết định**: thư viện mới `tauri-plugin-dialog` (hộp chọn thư mục chuẩn của Windows), gọi từ Rust nên không thêm quyền dialog cho WebView. Cấu hình máy là **đề xuất** theo Unity 6 URP + bản cài ~1,2 GB; mới chạy thử trên laptop RTX 3050 Ti 1920 × 1080, chưa đo trên máy cấu hình tối thiểu.
**Kiểm tra**: `npm run lint`, `npm run build`, `cargo clippy --all-targets` sạch; `cargo test --lib install_dir` 4/4 (chuyển bản cài sang thư mục trống và thư mục có sẵn file, thêm "AGVS Client", so đường dẫn). Trình duyệt 1280 × 800 và 1100 × 700 (tạm cho phiên giả để vào khung sau đăng nhập, đã trả lại): Cài đặt, Hướng dẫn tab Laptop / PC.
**Chưa kiểm**: bấm Đổi thư mục / Mở thư mục trên app desktop thật (hộp chọn thư mục, chuyển sang ổ khác), tải bản mới vào thư mục tự chọn.
**Ảnh hưởng Agent-Rules**: 01 §2 (tauri-plugin-dialog), §7 (thư mục cài); 03.

### 2026-11-21 · LCH-DEV · Chưa có bản phát hành mà máy đã có bản mô phỏng thì vẫn vào được

**Đã làm** (nhánh `feature/LCH-DEV-chay-ban-tren-may`; Duy 21/11: Launcher trỏ VPS báo "Chưa có bản phát hành", không mở được bản Unity vừa build chép vào máy)

- `useClientUpdate.offeredStage` (và bản xem trước `useUpdatePreview`): Backend chưa phát hành bản Simulation Client nào (`/client/version` NOT_FOUND) nhưng `client_installed` thấy bản trên máy → trạng thái `up-to-date`, nút chính là "Vào mô phỏng" (mở Unity bằng vé như thường). Chưa có bản trên máy thì vẫn "Chưa có bản phát hành". Có bản phát hành thì giữ nguyên luồng so phiên bản / cập nhật.

**Cách test**: `npm run tauri:build` với `VITE_API_URL=https://agvs-api.hisoft.vn/api/v1` → mở `src-tauri/target/release/agvs-launcher.exe`, đăng nhập (VPS chưa có bản phát hành, máy có `%LOCALAPPDATA%\AGVS\Client\1.0.0\AGVS-Simulator`): nút "Vào mô phỏng" bấm được, Unity mở.
**Đã kiểm**: `npm run typecheck`, `npm run lint` sạch; build release.
**Chưa kiểm**: bấm "Vào mô phỏng" mở Unity thật (Duy tự thử).
**Ảnh hưởng Agent-Rules**: 03.

### 2026-11-17 · L-UI-10 · Logo riêng của Launcher, nút X hỏi thu nhỏ hay thoát

**Đã làm**: Logo Launcher mới (ảnh Duy gửi): tách nền trắng theo khung bo góc (bán kính ≈ 20 % cạnh, mép khử răng cưa), phóng
lên 1024 px → `npx tauri icon` sinh lại `src-tauri/icons` (icon app, khay, bộ cài) + `public/media/images/brand/launcher-logo.png`
(256 px) + favicon. Thanh tiêu đề, thanh điều hướng, màn đăng nhập, màn cập nhật Launcher, màn chờ dùng logo mới thay ô
`bg-logo` + logo AGVS trắng (logo đó là của bản mô phỏng); bỏ `agvs-icon-white.png`, `favicon.svg`. Nút X / Alt+F4: Rust chặn
đóng, gửi `close-requested`; `QuitGuard` hỏi "Thu nhỏ xuống khay" (`app_hide`) hay "Thoát hẳn" (mô phỏng đang chạy → MSG-79);
`QuitGuard` dời ra ngoài `LauncherUpdateGate`.
**Quyết định**: không làm ô "ghi nhớ lựa chọn" vì Cài đặt còn là màn chờ, lưu rồi không có chỗ đổi lại. Trước đây X khi không
chạy mô phỏng là thoát luôn, khi đang chạy là ẩn — nay luôn hỏi.
**Kiểm tra**: lint 0 warning, build, cargo check; trình duyệt 1280×800: logo ở thanh tiêu đề + màn đăng nhập. `npx tauri build
--debug` (tắt `createUpdaterArtifacts`, máy không có khóa ký) ra bộ cài NSIS; icon trong exe và bộ cài là logo mới. Chưa bấm X
trên bản build (chờ Duy).
**Ảnh hưởng Agent-Rules**: 01 §7 (nút X), §8 (logo); 03.

### 2026-11-17 · LCH-DEV · Unity Editor dùng tài khoản đang đăng nhập ở Launcher

**Đã làm**: `src-tauri/src/dev_bridge.rs` (chỉ biên dịch ở bản dev, `#[cfg(debug_assertions)]`): Launcher `npm run tauri:dev` nghe
`127.0.0.1:47321`; `GET /dev/launch-ticket` kèm header `X-AGVS-Editor: 1` → xin vé qua `AuthState::launch_ticket` (phiên đang đăng
nhập) và trả `{ ticket, api }`. Unity `GameBootstrap` (chỉ trong Editor) bấm Play ở Bootstrap mà chưa có vé thì gọi cầu nối rồi đổi
vé như khi Launcher mở bản mô phỏng thật. tokio thêm tính năng `net`.
**Quyết định**: không đổi luồng vé (SRS 3.8.2) — token vẫn không rời Rust, Editor chỉ nhận vé 60 giây dùng một lần. Bản phát hành
không có cầu nối. Chỉ nghe loopback; bắt buộc header riêng để trang web trong trình duyệt không xin vé hộ được (header lạ cần
preflight CORS, cầu nối không trả lời preflight). Chưa đăng nhập → 401 `AUTH_REQUIRED`, Unity chạy chế độ dev như cũ.
**Kiểm tra**: `cargo check`; `tauri:dev` chạy lại; curl có header → 401 `AUTH_REQUIRED` khi chưa đăng nhập, không header → 403.
**Ảnh hưởng Agent-Rules**: 01 §7 (cầu nối dev cho Unity Editor); 03.

### 2026-11-13 · LCH-03 · Cập nhật bản mô phỏng, mở Unity bằng vé, khay

**Đã làm**: `src-tauri/src/commands/client.rs` (bản đã cài, tải + SHA-256 + giải nén + cài, hủy tải, mở `AGVS.exe` bằng
vé dùng một lần, đọc `client-status.json`), `AuthState::launch_ticket`; `lib.rs` thêm icon khay, nút X chỉ ẩn khi Unity
chạy, `app_quit` (MSG-79). UI: `hooks/useClientUpdate.ts` (nút chính Tải / Cập nhật / tiến độ / Thử lại thật),
`hooks/useClientSession.ts` (Vào mô phỏng, Đang mở / Đang chạy, "Luyện tập · bài — bước", lỗi MSG-21 / MSG-23),
`app/QuitGuard.tsx`. Trình duyệt vẫn dùng bản giả lập để xem giao diện.

**Quyết định**: mỗi bản cài một thư mục, đổi tên từ thư mục tạm để lỗi giữa chừng không hỏng bản đang dùng. Chỉ một lượt cài
mỗi lúc; không cài khi Unity chạy. Gói phải HTTPS ở bản release. Mở Unity xong mà 30 giây chưa thấy tiến trình → báo lỗi.

**Kiểm tra**: lint, typecheck, cargo check. Test đầu-cuối trên `target/debug/agvs-launcher.exe` + Backend local, điều
khiển WebView2 qua CDP, dùng **AGVS.exe giả** (.NET, làm đúng hợp đồng: đọc `--launch-ticket`/`--api`, gọi
`/auth/exchange-ticket`, ghi `client-status.json`, đóng khi WM_CLOSE) phát hành bản 1.0.0 bắt buộc bằng SQL: chưa cài → Tải →
cài xong "Vào mô phỏng", 1.0.0 Mới nhất → mở: Unity giả **đổi vé OK (200)**, Home "Luyện tập · Đẩy lùi A320 — Bước 2/5" →
nút X không thoát → thoát chưa xác nhận bị chặn (`SIMULATOR_RUNNING`) → xác nhận: Unity nhận WM_CLOSE, ghi CLOSED, Launcher
thoát. Bản 1.0.1 sai SHA-256: "Thử cập nhật lại · Gói lỗi SHA-256", gói bị xóa, 1.0.0 giữ nguyên, Vào mô phỏng bị khoá.
**Chưa test với Unity build thật** (máy chưa có AGVS.exe Unity).

**Cần chốt với Backend**: chưa có `POST /client-releases` (UC-04) để phát hành bản Unity → hiện phải chèn SQL; tên miền
HTTPS + MinIO để `downloadUrl` dùng được ở bản release.

**Ảnh hưởng Agent-Rules**: 01 §1 (bảng việc), §7 (cập nhật, mở Unity, khay); 03.

### 2026-11-13 · L-UI-09 · Giao diện Login + Home "xám công nghiệp"

**Đã làm**: Duy chọn mockup Login + Main (Manrope, khung xám, viên đen) → code vào Launcher.

- Token mới trong `globals.css` (sáng; `frame`, `surface`, `gold`, `*-soft`, `stage-*`), font Manrope variable thay
  Be Vietnam Pro, component nền đổi theo (button, input viên tròn, card bo 28px, tooltip viên đen); thêm `switch`, `popover`.
- `WindowFrame` (TitleBar 34px + khung bo góc) dùng cho mọi màn; `IconRail` mới có chấm đen trượt tới mục đang chọn;
  nội dung đổi mục thì trượt lên + hiện dần.
- Login: trái giới thiệu (A320 + F16D lăn vào, trôi nhẹ; dải Ngày/Đêm/Mưa/Sương mù tự chuyển và đổi sắc ảnh), phải thẻ
  biểu mẫu (ô viên tròn có icon, công tắc Ghi nhớ, "Quên mật khẩu?" mở gợi ý, nút đen có mũi tên xoay, lỗi trượt xuống).
- Home: `HomeHeader` (lọc bài, chuông thông báo rung khi có tin mới + popover, thẻ người dùng mở P-01), `HeroStage` (slide
  bài được giao tự chuyển 8 giây có thanh tiến độ, xe cũ lăn ra trái / xe mới lăn vào từ phải, mũi tên + chấm chọn bài; nền
  đổi mượt theo điều kiện: đêm có đèn sân đỗ nhấp nháy, mưa có vệt nước rơi, sương mù trôi), `ConditionToggle` (viên trượt,
  phím mũi tên), `LaunchControl` (Vào mô phỏng / Cập nhật bắt buộc có vệt sáng quét / tùy chọn là nút tròn bung chữ khi rê /
  đang tải có lớp vàng đầy dần + nút hủy / xác minh / cài / lỗi), `AssignmentsPanel` (số đếm chạy lên, bấm dòng để chiếu bài),
  `SystemPanel` (máy chủ, phiên bản + kiểm tra cập nhật, phiên mô phỏng).
- Ảnh xe/tàu bay tách nền render từ model Unity (`public/media/images/vehicles`, WebP), logo AGVS (`brand/agvs-icon.png`).

**Quyết định**: thanh điều hướng bỏ Bài được giao / Kết quả / Thư viện xe (thuộc Unity theo 01 §1), còn Trang chủ, Hồ sơ,
Hướng dẫn (màn chờ), Cài đặt, Đăng xuất. Điều kiện trên sân khấu chỉ là **xem trước** (đổi cảnh), không gửi sang Unity. Danh
sách bài trên Home chỉ có tên, xe, mã kịch bản, hạn — không điểm số. Trạng thái máy chủ tạm theo `navigator.onLine` tới khi
có API (1.10). Giảng viên / quản lý không có bài được giao: sân khấu giới thiệu F16D, F4D, đẩy lùi A320.

**Kiểm tra**: `npm run lint` 0 warning, `npm run build` qua; chụp màn hình qua Edge headless ở 1280×800 và 1100×700: Login
(trống, lỗi sai mật khẩu, đã điền + gợi ý quên mật khẩu), Home (tùy chọn, đêm + bắt buộc, mưa + đang tải, sương mù + sẵn
sàng, popover thông báo). `npm run tauri:build` (tắt `createUpdaterArtifacts` vì máy không có khóa ký) ra bộ cài NSIS.

**Bổ sung (Duy góp ý sau khi test)**: logo cửa sổ + icon app đổi sang logo AGVS trắng (từ AGVS_Material); nút sáng/tối trên
Đăng xuất (bộ token `.dark`, đổi chế độ lan vòng tròn từ nút); gộp Cập nhật vào nút Play — bản tùy chọn cũng phải cập nhật
mới vào được (Duy chốt; SRS cho phép dùng bản cũ, cần xác nhận lại khi rà SRS).

**Gộp LCH-01 (PR #26 của Lanh) vào nhánh này (13/11, Duy yêu cầu nối Backend)**: giữ giao diện mới, lấy toàn bộ logic xác thực
Rust (login, refresh, Ghi nhớ, đổi mật khẩu, MSG-79/80). Thêm command `client_get` (whitelist `client/version`,
`client/exercises`) và `server_health`; Home trên app desktop hiện bài được giao + bản phát hành thật, trạng thái máy chủ thật.
Backend chưa có bản phát hành → nút chính "Chưa có bản phát hành". `ClientExerciseDto` không có mã xe / mã kịch bản → Home
chỉ hiện tên bài, lớp, hạn. Kiểm tra: chạy `target/debug/agvs-launcher.exe` với Backend local (`develop` 2007f80), WebView2
mở cổng debug và tự đăng nhập: sai mật khẩu ra MSG-01, `trainee` vào Home, máy chủ Trực tuyến. Bản **release** chỉ nhận HTTPS
nên cần tên miền thật mới đăng nhập được; test với Backend local dùng `npx tauri build --debug`.

**Ảnh hưởng Agent-Rules**: 01 §2 (font), §4 (cấu trúc), §8 (viết lại phong cách giao diện, chế độ tối, logo); 03.

**Gợi ý cho người làm tiếp**: PR #26, #27 của Lanh đụng `LoginPage`, `LoginForm`, `HomePage`, `AppShell` — rebase lên
develop sau khi L-UI-09 merge và chuyển sang `WindowFrame` + token mới.

### 2026-11-12 · LCH-01 · Kết quả nghiệm thu với Unity Windows

**Kiểm tra**. Tauri trên Windows, Backend `develop` (`e00762a`) với PostgreSQL Docker và Unity `/main/develop`
changeset `169`. Bản Windows test dùng tài nguyên TextMesh Pro cục bộ và vào thẳng T-02 sau đăng nhập.
Vé được cấp qua API test vì nút Vào mô phỏng còn thuộc LCH-03. Launcher và Unity dùng chung phiên xác thực.

**Kết quả**. LS-04, LS-06, AR-01, AR-02, AR-04 và AR-05 đạt. Ở LS-06, phiên bị thay hiển thị MSG-80 và
`AGVS.exe` thật đóng. AR-07 chưa đạt yêu cầu gửi `ABORTED` trong luồng đăng xuất.

**AR-07**

1. Vào T-02 **Khởi động động cơ F4D** và chờ Backend ghi `IN_PROGRESS`. Bấm Đăng xuất trên Launcher rồi chọn
   **Hủy** trong MSG-79. Unity tiếp tục chạy và phiên vẫn `IN_PROGRESS`.
2. Bấm Đăng xuất lần nữa rồi xác nhận MSG-79. Launcher gửi `WM_CLOSE`, chờ `AGVS.exe` thoát, gọi
   `POST /auth/logout` (`204`), xóa mục Credential Manager và trở về màn đăng nhập. PostgreSQL xác nhận hết
   refresh token còn hiệu lực. Phiên tập vẫn `IN_PROGRESS` ngay sau khi Unity đóng.
3. `LearnController.OnDestroy()` gọi `LearnSessionLink.Abort()`. Unity lưu bản ghi `LEFT` vào hàng đợi local,
   rồi báo `UnityWebRequest system is not yet available or has already been shut down` khi gửi. Backend nhận
   `POST /sessions/start` (`201`) và logout (`204`). Lần gửi bản ghi kết thúc chưa tới `POST /sessions` lúc thoát.
4. Mở lại Unity với cùng tài khoản. `POST /sessions` trả `200` khi gửi bù và PostgreSQL chuyển đúng phiên đó
   sang `ABORTED / LEFT / 0 điểm`.

**Việc còn lại**. Unity cần hoàn tất lượt gửi khi hệ thống mạng còn hoạt động, trước khi tiến trình thoát.
Chạy lại bước 1–2 và xác nhận PostgreSQL đã ghi `ABORTED / LEFT / 0 điểm` ngay khi Launcher trở về màn đăng nhập.

**Ảnh hưởng Agent-Rules**. Cập nhật trạng thái nghiệm thu trong 03.

### 2026-11-11 · LCH-01 · Xác thực Launcher với Backend

**Đã làm**: nối login, refresh, kiểm tra phiên và logout qua Rust với `client: "launcher"`. Thêm Ghi nhớ bằng
Windows Credential Manager, P-01 đổi mật khẩu, MSG-19 chờ 5 giây, MSG-79 xác nhận đóng mô phỏng và MSG-80 khi
phiên bị thay. BE-03 (#88) đã vào Backend `develop` qua PR #98.

**Quyết định**: React chỉ nhận hồ sơ. Phiên tối đa 8 giờ, refresh và đổi mật khẩu giữ nguyên thời điểm hết phiên.
Launcher gửi `WM_CLOSE` tới cửa sổ `AGVS.exe` trong phiên Windows hiện tại. Khi người dùng xác nhận MSG-79,
Launcher chờ Unity đóng trước khi thu hồi token để Unity có thể nộp phiên `ABORTED`.

**Kiểm tra**: lint, build, format, cargo check và Tauri dev trên Windows. Qua LS-04, LS-06 (hai tiến trình
Launcher), AR-01, AR-02, AR-03, AR-04, AR-05 trên Backend và PostgreSQL cục bộ. Đã kiểm tra MSG-03
với tài khoản bị khóa và refresh khi access token hết hạn trong lúc Launcher đang mở. AR-07 đã kiểm tra
Hủy/Xác nhận MSG-79, đóng cửa sổ thử và đăng xuất. Còn cần xác minh bản ghi `ABORTED` từ Unity thật.

**Thay đổi hợp đồng API**: dùng các endpoint auth và profile hiện có.
**Ảnh hưởng Agent-Rules**: 01 §1, §2, §3, §7; 03.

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
