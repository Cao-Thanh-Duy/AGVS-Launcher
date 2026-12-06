import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { toApiError } from '@/api/client';
import { inTauri, invokeDesktop } from '@/shared/lib/tauri';

import type { AssignmentItem, HomeOverview, UpdatePreview, UpdateStage } from '../types';

/*
 * App desktop: lấy bản phát hành + bài được giao thật qua command Rust `client_get` (token ở Rust).
 * Chạy trên trình duyệt (npm run dev): dữ liệu giả MOCK để dựng giao diện.
 * Bản trên máy, tải / SHA-256 / cài thật: hooks/useClientUpdate.ts (command Rust `client_install`).
 */
const MOCK: HomeOverview = {
  installedVersion: '1.4.2',
  publishedVersion: '1.5.0',
  packageSizeBytes: 256 * 1024 * 1024,
  releaseMandatory: false,
  release: null,
  source: 'preview',
  assignments: {
    openCount: 3,
    items: [
      {
        id: 'ex-pb-01',
        title: 'Pushback A320',
        vehicle: 'F16D',
        scenarioCode: 'PB-01',
        aircraft: 'A320 · 64 tấn',
        className: 'K18-01',
        dueAt: '2026-11-18T17:00:00+07:00',
      },
      {
        id: 'ex-tw-02',
        title: 'Kéo đoàn dolly',
        vehicle: 'F4D',
        scenarioCode: 'TW-02',
        aircraft: null,
        className: 'K18-01',
        dueAt: '2026-11-21T17:00:00+07:00',
      },
      {
        id: 'ex-tb-03',
        title: 'Nối càng kéo ban đêm',
        vehicle: 'F16D',
        scenarioCode: 'TB-03',
        aircraft: null,
        className: 'K18-01',
        dueAt: '2026-11-25T17:00:00+07:00',
      },
    ],
  },
};

export const homeKeys = { overview: ['home', 'overview'] as const };

interface ClientVersionDto {
  version: string;
  mandatory: boolean;
  downloadUrl: string;
  sha256: string;
  sizeBytes: number | string;
}

interface ClientExerciseDto {
  exerciseId: string;
  exerciseName: string;
  assignmentId: string | null;
  className: string | null;
  dueAt: string | null;
}

const MAX_ITEMS = 3;

async function getOverviewServer(): Promise<HomeOverview> {
  const [version, exercises, installed] = await Promise.all([
    invokeDesktop<ClientVersionDto>('client_get', { resource: 'version' }).catch((failure: unknown) => {
      // Chưa phát hành bản nào: không phải lỗi của trang chủ
      if (toApiError(failure)?.code === 'NOT_FOUND') return null;
      throw failure;
    }),
    invokeDesktop<{ assigned: ClientExerciseDto[] }>('client_get', { resource: 'exercises' }),
    invokeDesktop<{ version: string } | null>('client_installed'),
  ]);
  // Hạn gần nhất lên trước; bài không có hạn xuống cuối
  const assigned = [...exercises.assigned].sort(
    (a, b) => (a.dueAt ? Date.parse(a.dueAt) : Infinity) - (b.dueAt ? Date.parse(b.dueAt) : Infinity),
  );
  const items: AssignmentItem[] = assigned.slice(0, MAX_ITEMS).map((e) => ({
    id: e.assignmentId ?? e.exerciseId,
    title: e.exerciseName,
    vehicle: null,
    scenarioCode: null,
    aircraft: null,
    className: e.className,
    dueAt: e.dueAt,
  }));
  return {
    installedVersion: installed?.version ?? null,
    publishedVersion: version?.version ?? null,
    packageSizeBytes: Number(version?.sizeBytes ?? 0),
    releaseMandatory: version?.mandatory ?? false,
    release: version ? { downloadUrl: version.downloadUrl, sha256: version.sha256 } : null,
    source: 'server',
    assignments: { openCount: assigned.length, items },
  };
}

function getOverviewMock(): Promise<HomeOverview> {
  return new Promise((resolve) => window.setTimeout(() => resolve(MOCK), 450));
}

export function useHomeOverview() {
  return useQuery({
    queryKey: homeKeys.overview,
    queryFn: inTauri ? getOverviewServer : getOverviewMock,
    staleTime: 60_000,
    // LCH-10: tự hỏi bản phát hành mới 2 phút một lần (kể cả khi Launcher ẩn ở khay) và khi mở lại cửa sổ — Duy 27/11:
    // trước đây phải thoát Launcher vào lại mới thấy nút Cập nhật
    refetchInterval: inTauri ? 2 * 60_000 : false,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: inTauri,
  });
}

const DOWNLOAD_STEP = 16 * 1024 * 1024;
const DOWNLOAD_SPEED = 32 * 1024 * 1024;

/** Các trạng thái có thể chọn trong bản dev để kiểm tra đủ giao diện mà không tải tệp thật. */
export function useUpdatePreview(overview: HomeOverview): UpdatePreview {
  const [stage, setStage] = useState<UpdateStage>('checking');
  const [offeredStage, setOfferedStage] = useState<'optional' | 'mandatory' | 'not-installed'>(
    overview.releaseMandatory ? 'mandatory' : 'optional',
  );
  const [installedVersion, setInstalledVersion] = useState(overview.installedVersion);
  const [downloadedBytes, setDownloadedBytes] = useState(0);

  useEffect(() => {
    if (stage === 'checking') {
      const timer = window.setTimeout(
        () =>
          setStage(
            overview.publishedVersion === null
              ? installedVersion === null
                ? 'no-release'
                : 'up-to-date'
              : installedVersion === null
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
          if (overview.publishedVersion) setInstalledVersion(overview.publishedVersion);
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
