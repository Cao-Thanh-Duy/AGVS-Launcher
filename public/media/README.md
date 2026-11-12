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

## Nền Launcher

`launcher/f16d-apron-night.webp` được tạo bằng ImageGen tích hợp, dựa trên ảnh F16D trong Unity của nhóm và
đối chiếu hình ngoại thất ở chương 2 của [M-096](https://drive.google.com/file/d/1UGtF9BHpePR6tLW1G8PXM7cfGpBVKLRB/view).

<details>
<summary>Prompt tạo ảnh</summary>

> Edit the first image, the dark wet airport apron wallpaper. Use image 2 as the exact subject reference from our Unity build. Remove the generic white tug entirely and composite ONLY the identical BLISS-FOX F16D from image 2 into its place. Treat the vehicle in image 2 like a cutout of the actual 3D model, preserving its front three-quarter perspective (front cab faces toward camera and a little to the left, long engine deck extends right), exact silhouette, dimensions, wheel positions, roof, glazing, markings and mechanical details; do not redesign it. The vehicle has a low wide yellow rounded-corner single cabin, large curved panoramic dark front windshield with wipers, black outer mirrors on long squared arms, a slim yellow roof with a small amber beacon, long exposed LOW yellow engine deck, red side panels and red triangular patches around round headlights, two large white-rimmed wheels visible on the near side, diagonal yellow-black bumper strip, protruding red front tow hitch and small AGVS marks as in the reference. There is no hood in front of the cab. Keep the reference livery visible, subdued by real night illumination rather than repainting white or gray. Fit the whole vehicle into the lower-left quarter to third with enough margin; ground it with a soft contact reflection on the wet apron. Leave the parked airplane faded at far left, the soft silvery mist, dark quiet upper and right negative space, shadows, wet pavement and composition of image 1 intact. No other vehicle, no airport clutter, no UI, no overlay text, no watermark. Deliver a single landscape 16:9 wallpaper with safe crop in the left-middle for a portrait 9:16 UI.

</details>
