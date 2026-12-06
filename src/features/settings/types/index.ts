/** Thư mục cài bản mô phỏng (command Rust `client_install_dir`, LCH-04). */
export interface InstallDirInfo {
  path: string;
  defaultPath: string;
  isDefault: boolean;
  /** Phiên bản đang cài trong thư mục (null nếu chưa cài). */
  installedVersion: string | null;
  usedBytes: number;
  /** Chỗ trống còn lại trên ổ chứa thư mục (null nếu Windows không trả). */
  freeBytes: number | null;
}
