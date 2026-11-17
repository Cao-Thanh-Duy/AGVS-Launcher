// Ảnh tĩnh trong public/media — nguồn + giấy phép: public/media/README.md
export const MEDIA = {
  login: '/media/images/login/apron-night.jpg',
  nextExercise: '/media/images/home/next-exercise.jpg',
  scenarios: {
    pushbackA320: '/media/images/scenarios/pushback-a320.jpg',
    towbarConnect: '/media/images/scenarios/towbar-connect.jpg',
    nightRain: '/media/images/scenarios/night-rain.jpg',
  },
  // Ảnh tách nền render từ model Unity của AGVS (L-UI-09)
  brand: {
    // Logo riêng của Launcher (Duy gửi 17/11): ô navy bo góc, góc trong suốt, 256 px. Logo AGVS trắng là của bản mô phỏng.
    launcher: '/media/images/brand/launcher-logo.png',
  },
  vehicles: {
    pushbackA320: '/media/images/vehicles/pushback-a320-f16d.webp',
    f16dSide: '/media/images/vehicles/f16d-side.webp',
    f4dSide: '/media/images/vehicles/f4d-side.webp',
  },
} as const;
