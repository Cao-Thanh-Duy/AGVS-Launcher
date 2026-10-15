import type { SVGProps } from 'react';

/*
 * Bộ icon riêng của AGVS (nét 1.8, khung 24, màu theo currentColor, cỡ theo className / font-size).
 * Icon tiện ích chung (mắt, dấu X, mũi tên…) lấy từ lucide-react; icon mang nghĩa nghiệp vụ AGVS vẽ ở đây.
 */
type IconProps = SVGProps<SVGSVGElement>;

function Base({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

/** Logo AGVS: tàu bay nhìn từ trên xuống (giống AGVS_Web) */
export function AgvsLogo(props: IconProps) {
  return (
    <svg viewBox="0 0 48 48" width="1em" height="1em" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M24 3c1.6 0 2.6 1.6 2.6 4v11.5l16.4 9.2v3.6l-16.4-4.6v9.4l4.6 3.4v3l-7.2-2.1-7.2 2.1v-3l4.6-3.4v-9.4L5 31.3v-3.6l16.4-9.2V7c0-2.4 1-4 2.6-4z" />
    </svg>
  );
}

/** Trang chủ = tháp điều khiển sân bay */
export function TowerIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M8 9h8l-1.2 3.5H9.2L8 9Z" />
      <path d="M7 6.5h10L16 9H8L7 6.5Z" />
      <path d="M12 3v3.5" />
      <path d="M10 12.5 9 21h6l-1-8.5" />
      <path d="M6 21h12" />
    </Base>
  );
}

/** Bài được giao = bảng kẹp có danh sách và dấu tích */
export function AssignmentIcon(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="5" y="4" width="14" height="17" rx="2.5" />
      <path d="M9 4V3h6v1" />
      <path d="m8.5 10 1.3 1.3L12 9" />
      <path d="M14 10.2h2" />
      <path d="m8.5 15 1.3 1.3L12 14" />
      <path d="M14 15.2h2" />
    </Base>
  );
}

/** Kết quả = vòng điểm có kim */
export function ScoreIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4.5 17a8.5 8.5 0 1 1 15 0" />
      <path d="M12 13.5 15.5 9" />
      <circle cx="12" cy="14" r="1.4" />
      <path d="M7 17h10" />
    </Base>
  );
}

/** Thư viện xe 360° = xe kéo nhìn ngang + mũi tên xoay */
export function Vehicle360Icon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4 14.5h12.5l1.5-3h-4l-1-3H8l-1 3H4v3Z" />
      <circle cx="7.5" cy="15.5" r="1.6" />
      <circle cx="14.5" cy="15.5" r="1.6" />
      <path d="M18 14.5h2.5" />
      <path d="M3 19.5c2.5 1.4 5.6 2 9 2s6.5-.6 9-2" />
      <path d="m19.2 18.4 1.8 1.1-1.1 1.8" />
    </Base>
  );
}

/** Cài đặt = bánh răng */
export function SettingsIcon(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5" />
      <circle cx="12" cy="12" r="6.5" />
    </Base>
  );
}

/** Đăng xuất = cửa + mũi tên ra */
export function LogoutIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M14 4H6.5A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20H14" />
      <path d="M10 12h10" />
      <path d="m17 8.5 3.5 3.5-3.5 3.5" />
    </Base>
  );
}

/** Vào mô phỏng = nút phát */
export function PlayIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
    </svg>
  );
}

/** Điều kiện ban đêm */
export function NightIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />
    </Base>
  );
}

/** Điều kiện mưa */
export function RainIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M7 15a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 8a3.5 3.5 0 0 1 .5 7H7Z" />
      <path d="m8 18-1 2.5M12 18l-1 2.5M16 18l-1 2.5" />
    </Base>
  );
}

/** Xe kéo đẩy (towbar) — gắn cạnh tên phương tiện */
export function TugIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M3 15h10l1.5-3H11l-.8-3H6.2L5.5 12H3v3Z" />
      <circle cx="6" cy="16" r="1.5" />
      <circle cx="11" cy="16" r="1.5" />
      <path d="M14.5 13.5H21" />
      <circle cx="21" cy="13.5" r=".8" />
    </Base>
  );
}

/** Bản mô phỏng đã cập nhật = hộp + dấu tích */
export function PackageCheckIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M20 8.5 12 4 4 8.5v7L12 20l8-4.5v-7Z" />
      <path d="M4.5 8.8 12 13l7.5-4.2M12 13v7" />
    </Base>
  );
}
