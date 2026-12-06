import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import { toApiError } from '@/api/client';
import { inTauri, invokeDesktop, listenDesktop } from '@/shared/lib/tauri';

import { homeKeys, useUpdatePreview } from '../api/homeApi';
import type { HomeOverview, UpdatePreview, UpdateStage } from '../types';

interface Progress {
  stage: 'downloading' | 'verifying' | 'installing';
  downloaded: number;
  total: number;
  bytesPerSecond: number;
}

function offeredStage(overview: HomeOverview, installed: string | null): UpdateStage {
  // Máy chủ chưa phát hành bản nào nhưng máy đã có bản mô phỏng (cài tay / chép từ bản build) → cho vào bằng bản trên máy
  if (overview.publishedVersion === null || overview.release === null)
    return installed === null ? 'no-release' : 'up-to-date';
  if (installed === null) return 'not-installed';
  if (installed === overview.publishedVersion) return 'up-to-date';
  return overview.releaseMandatory ? 'mandatory' : 'optional';
}

/**
 * Cập nhật bản mô phỏng thật (CB-3.2): so bản trên máy với bản phát hành, tải + SHA-256 + cài qua command Rust
 * `client_install`, tiến độ nhận từ sự kiện `client-install-progress`. Cùng kiểu trả về với useUpdatePreview.
 */
function useClientUpdate(overview: HomeOverview): UpdatePreview {
  const queryClient = useQueryClient();
  const [installedVersion, setInstalledVersion] = useState(overview.installedVersion);
  const [busy, setBusy] = useState<UpdateStage | null>(null);
  const [failed, setFailed] = useState<UpdateStage | null>(null);
  const [checking, setChecking] = useState(false);
  const [progress, setProgress] = useState({ downloaded: 0, speed: 0 });
  const cancelled = useRef(false);

  // Dữ liệu mới từ Backend (Kiểm tra cập nhật) → đọc lại bản trên máy (cập nhật state trong lúc render)
  const [seenOverview, setSeenOverview] = useState(overview);
  if (seenOverview !== overview) {
    setSeenOverview(overview);
    setInstalledVersion(overview.installedVersion);
    setChecking(false);
  }

  // LCH-10: thấy bản mới khác bản trên máy thì báo Windows một lần mỗi phiên bản (chỉ hiện khi không nhìn Launcher)
  const notified = useRef<string | null>(null);
  const offered = offeredStage(overview, installedVersion);
  useEffect(() => {
    const version = overview.publishedVersion;
    if (!version || (offered !== 'optional' && offered !== 'mandatory') || notified.current === version)
      return;
    notified.current = version;
    void invokeDesktop('app_notify_update', { version, mandatory: offered === 'mandatory' }).catch(
      () => undefined,
    );
  }, [offered, overview.publishedVersion]);

  useEffect(() => {
    const unlisten = listenDesktop<Progress>('client-install-progress', (p) => {
      setBusy(p.stage);
      setProgress({ downloaded: p.downloaded, speed: p.bytesPerSecond });
    });
    return () => void unlisten.then((stop) => stop());
  }, []);

  const startDownload = () => {
    if (!overview.release || !overview.publishedVersion || busy) return;
    cancelled.current = false;
    setFailed(null);
    setBusy('downloading');
    setProgress({ downloaded: 0, speed: 0 });
    invokeDesktop<{ version: string }>('client_install', {
      request: {
        version: overview.publishedVersion,
        downloadUrl: overview.release.downloadUrl,
        sha256: overview.release.sha256,
        sizeBytes: overview.packageSizeBytes,
      },
    })
      .then((installed) => setInstalledVersion(installed.version))
      .catch((failure: unknown) => {
        const code = toApiError(failure)?.code;
        if (code === 'CLIENT_DOWNLOAD_CANCELLED' || cancelled.current) return;
        setFailed(code === 'CLIENT_CHECKSUM_MISMATCH' ? 'checksum-error' : 'download-error');
      })
      .finally(() => setBusy(null));
  };

  const stage: UpdateStage = checking
    ? 'checking'
    : (busy ?? failed ?? offeredStage(overview, installedVersion));

  return {
    stage,
    releaseMandatory: overview.releaseMandatory || installedVersion === null,
    installedVersion,
    downloadedBytes: progress.downloaded,
    speedBytesPerSecond: Math.max(1, progress.speed),
    setPreviewStage: () => undefined,
    checkForUpdates: () => {
      setChecking(true);
      setFailed(null);
      void queryClient.invalidateQueries({ queryKey: homeKeys.overview });
    },
    startDownload,
    cancelDownload: () => {
      cancelled.current = true;
      void invokeDesktop('client_cancel_install');
    },
  };
}

/** App desktop dùng bản thật; trình duyệt (npm run dev) dùng bản giả để xem đủ trạng thái giao diện. */
export const useUpdate = inTauri ? useClientUpdate : useUpdatePreview;
