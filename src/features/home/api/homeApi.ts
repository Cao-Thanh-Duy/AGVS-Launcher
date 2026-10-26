import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import type { HomeOverview, UpdatePreview, UpdateStage } from '../types';

// L-UI-02 chỉ mô phỏng dữ liệu; API phiên bản, tải gói và command Rust thuộc 1.10 / CB-3.2.
const MOCK: HomeOverview = {
  installedVersion: '1.4.2',
  publishedVersion: '1.5.0',
  packageSizeBytes: 256 * 1024 * 1024,
  assignments: {
    openCount: 3,
    nearest: {
      title: 'Đẩy lùi A320 tại vị trí 12',
      className: 'K18-01',
      dueAt: '2026-11-02T17:00:00+07:00',
    },
  },
};

export const homeKeys = { overview: ['home', 'overview'] as const };

function getOverviewMock(): Promise<HomeOverview> {
  return new Promise((resolve) => window.setTimeout(() => resolve(MOCK), 450));
}

export function useHomeOverview() {
  return useQuery({ queryKey: homeKeys.overview, queryFn: getOverviewMock, staleTime: 60_000 });
}

const DOWNLOAD_STEP = 16 * 1024 * 1024;
const DOWNLOAD_SPEED = 32 * 1024 * 1024;

/** Các trạng thái có thể chọn trong bản dev để kiểm tra đủ giao diện mà không tải tệp thật. */
export function useUpdatePreview(overview: HomeOverview): UpdatePreview {
  const [stage, setStage] = useState<UpdateStage>('checking');
  const [offeredStage, setOfferedStage] = useState<'optional' | 'mandatory' | 'not-installed'>('optional');
  const [installedVersion, setInstalledVersion] = useState(overview.installedVersion);
  const [downloadedBytes, setDownloadedBytes] = useState(0);

  useEffect(() => {
    if (stage === 'checking') {
      const timer = window.setTimeout(
        () =>
          setStage(
            installedVersion === null
              ? 'not-installed'
              : installedVersion === overview.publishedVersion
                ? 'up-to-date'
                : offeredStage === 'mandatory'
                  ? 'mandatory'
                  : 'optional',
          ),
        900,
      );
      return () => window.clearTimeout(timer);
    }
    if (stage === 'downloading') {
      const timer = window.setInterval(() => {
        setDownloadedBytes((current) => Math.min(overview.packageSizeBytes, current + DOWNLOAD_STEP));
      }, 500);
      return () => window.clearInterval(timer);
    }
    if (stage === 'verifying' || stage === 'installing') {
      const timer = window.setTimeout(() => {
        if (stage === 'verifying') setStage('installing');
        else {
          setInstalledVersion(overview.publishedVersion);
          setStage('up-to-date');
        }
      }, 1400);
      return () => window.clearTimeout(timer);
    }
  }, [stage, installedVersion, offeredStage, overview.packageSizeBytes, overview.publishedVersion]);

  useEffect(() => {
    if (stage !== 'downloading' || downloadedBytes < overview.packageSizeBytes) return;
    const timer = window.setTimeout(() => setStage('verifying'), 350);
    return () => window.clearTimeout(timer);
  }, [stage, downloadedBytes, overview.packageSizeBytes]);

  const setPreviewStage = (next: UpdateStage) => {
    if (next === 'optional' || next === 'mandatory' || next === 'not-installed') setOfferedStage(next);
    if (next === 'not-installed') setInstalledVersion(null);
    else if (next === 'up-to-date') setInstalledVersion(overview.publishedVersion);
    else setInstalledVersion(overview.installedVersion);
    setDownloadedBytes(next === 'downloading' ? overview.packageSizeBytes / 2 : 0);
    setStage(next);
  };

  const startDownload = () => {
    if (stage === 'optional' || stage === 'mandatory' || stage === 'not-installed') setOfferedStage(stage);
    setDownloadedBytes(0);
    setStage('downloading');
  };

  return {
    stage,
    releaseMandatory: offeredStage === 'mandatory' || offeredStage === 'not-installed',
    installedVersion,
    downloadedBytes,
    speedBytesPerSecond: DOWNLOAD_SPEED,
    setPreviewStage,
    checkForUpdates: () => setStage('checking'),
    startDownload,
    cancelDownload: () => {
      setDownloadedBytes(0);
      setStage(offeredStage);
    },
  };
}
