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
  | 'not-installed';

export type VehicleCode = 'F16D' | 'F4D';

export interface AssignmentItem {
  id: string;
  title: string;
  vehicle: VehicleCode;
  scenarioCode: string;
  /** Tàu bay trong bài (vd. "A320 · 64 tấn"); null nếu bài không có tàu bay. */
  aircraft: string | null;
  className: string;
  dueAt: string;
}

/** Điều kiện xem trước trên sân khấu Home — chỉ đổi cảnh, không gửi sang Unity. */
export type StageCondition = 'day' | 'night' | 'rain' | 'fog';

export interface HomeOverview {
  installedVersion: string | null;
  publishedVersion: string;
  packageSizeBytes: number;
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
