export type UpdateStage =
  | 'checking'
  | 'up-to-date'
  | 'optional'
  | 'mandatory'
  | 'downloading'
  | 'verifying'
  | 'installing'
  | 'download-error'
  | 'checksum-error'
  | 'not-installed'
  /** Backend chưa phát hành bản Simulation Client nào (GET /client/version trả NOT_FOUND). */
  | 'no-release';

export type VehicleCode = 'F16D' | 'F4D';

export interface AssignmentItem {
  id: string;
  title: string;
  /** Backend (ClientExerciseDto) chưa trả mã xe / mã kịch bản → null; dữ liệu giả có đủ. */
  vehicle: VehicleCode | null;
  scenarioCode: string | null;
  /** Tàu bay trong bài (vd. "A320 · 64 tấn"); null nếu bài không có tàu bay. */
  aircraft: string | null;
  className: string | null;
  dueAt: string | null;
}

/** Điều kiện xem trước trên sân khấu Home — chỉ đổi cảnh, không gửi sang Unity. */
export type StageCondition = 'day' | 'night' | 'rain' | 'fog';

export interface HomeOverview {
  installedVersion: string | null;
  /** null = chưa có bản phát hành. */
  publishedVersion: string | null;
  packageSizeBytes: number;
  releaseMandatory: boolean;
  /** Gói để tải (chỉ có khi dữ liệu thật từ Backend). */
  release: { downloadUrl: string; sha256: string } | null;
  /** server = dữ liệu thật từ Backend (app desktop), preview = dữ liệu giả (chạy trên trình duyệt). */
  source: 'server' | 'preview';
  assignments: {
    openCount: number;
    /** Bài đang mở, sắp theo hạn gần nhất trước (tối đa vài bài — danh sách đầy đủ ở Unity S-04). */
    items: AssignmentItem[];
  };
}

export interface UpdatePreview {
  stage: UpdateStage;
  releaseMandatory: boolean;
  installedVersion: string | null;
  downloadedBytes: number;
  speedBytesPerSecond: number;
  setPreviewStage: (stage: UpdateStage) => void;
  checkForUpdates: () => void;
  startDownload: () => void;
  cancelDownload: () => void;
}
