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

export interface HomeOverview {
  installedVersion: string | null;
  publishedVersion: string;
  packageSizeBytes: number;
  assignments: {
    openCount: number;
    nearest: { title: string; className: string; dueAt: string } | null;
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
