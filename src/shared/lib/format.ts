// Định dạng theo vi-VN dùng chung toàn app (giống AGVS_Web) — không tự toLocaleString rải rác

/** "18/10" */
export function formatDayMonth(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  // Intl vi-VN in ra "18-10"; người dùng quen "18/10" nên tự ghép
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** 260 → "4 giờ 20 phút", 35 → "35 phút" */
export function formatMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m} phút`;
  return m === 0 ? `${h} giờ` : `${h} giờ ${m} phút`;
}

/** 6.5 → "6,5" */
export function formatDecimal(value: number): string {
  return value.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
}

/** Thời điểm mở khóa tài khoản, ví dụ "10:30 26/10/2026". */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

/** Kích thước và tốc độ gói cập nhật, hiển thị theo MB. */
export function formatMegabytes(bytes: number): string {
  return `${formatDecimal(bytes / (1024 * 1024))} MB`;
}

/** Dung lượng ổ đĩa: dưới 1 GB hiện MB ("850 MB"), từ 1 GB hiện GB ("1,2 GB"). */
export function formatBytes(bytes: number): string {
  const gb = bytes / (1024 * 1024 * 1024);
  return gb >= 1 ? `${formatDecimal(gb)} GB` : formatMegabytes(bytes);
}
