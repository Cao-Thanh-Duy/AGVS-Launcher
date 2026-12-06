# public/media — ảnh tĩnh

Đường dẫn dùng trong code khai báo MỘT chỗ ở `src/shared/constants/media.ts`.

```
media/images/<khu-vực>/   # login, home, scenarios — tên file kebab-case
```

Ảnh ≤ 300 KB, đã chỉnh màu + làm nét. Là khung hình trích từ footage Pexels (Pexels License — dùng miễn phí, không
bắt buộc ghi nguồn), cùng nguồn với trailer của AGVS_Web:

| File                           | Clip Pexels                                                                             |
| ------------------------------ | --------------------------------------------------------------------------------------- |
| `login/apron-night.jpg`        | https://www.pexels.com/video/a-pushback-tractor-pushing-a-plane-at-an-airport-11491951/ |
| `home/next-exercise.jpg`       | https://www.pexels.com/video/airbus-a320-ground-crew-at-night-airport-scene-39117898/   |
| `scenarios/pushback-a320.jpg`  | https://www.pexels.com/video/towing-airplane-at-airport-11451049/                       |
| `scenarios/towbar-connect.jpg` | https://www.pexels.com/video/person-connecting-a-plane-on-a-truck-9511633/              |
| `scenarios/night-rain.jpg`     | https://www.pexels.com/video/lufthansa-airplane-at-night-on-wet-tarmac-34218917/        |

Có ảnh chụp từ Unity thì thay file (giữ tên) để Launcher dùng hình của chính bản mô phỏng.

## Ảnh render từ Unity (L-UI-09)

Ảnh tách nền (WebP có kênh alpha) chụp từ model trong dự án Unity AGVS — tài sản của nhóm, không cần ghi nguồn ngoài:

| File                               | Nội dung                                                                                                                                                                      |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `brand/launcher-logo.png`          | Logo riêng của AGVS Launcher (Duy gửi 17/11), ô navy bo góc, góc trong suốt, 256 px. Bản 1024 px sinh icon app (`src-tauri/icons`). Logo AGVS trắng là của bản mô phỏng Unity |
| `vehicles/pushback-a320-f16d.webp` | F16D + towbar đẩy A320, nhìn ngang (mũi trái)                                                                                                                                 |
| `vehicles/f16d-side.webp`          | BLISS-FOX F16D nhìn ngang                                                                                                                                                     |
| `vehicles/f4d-side.webp`           | BLISS-FOX F4D góc 3/4                                                                                                                                                         |
