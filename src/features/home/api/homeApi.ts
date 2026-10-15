import { useQuery } from '@tanstack/react-query';

import { MEDIA } from '@/shared/constants/media';

import type { HomeOverview } from '../types';

// queryKey theo quy ước: [feature, resource, ...params]
export const homeKeys = {
  overview: ['home', 'overview'] as const,
};

/*
 * CB-3.1 chỉ dựng UI: dữ liệu GIẢ, không gọi mạng. Task sau ghép từ các endpoint thật
 * (bài được giao, kết quả, bản mô phỏng mới nhất) qua `http` trong src/api/client.ts.
 */
const MOCK: HomeOverview = {
  trainee: { fullName: 'Nguyễn Văn An', className: 'K18-01' },
  simulator: { version: '1.4.2', upToDate: true },
  next: {
    id: 'ex-pushback-a320-12',
    title: 'Đẩy lùi A320',
    route: 'Vị trí 12 → đường lăn A',
    vehicle: 'BLISS-FOX F16D',
    conditions: ['night', 'rain'],
    dueAt: '2026-10-18T17:00:00+07:00',
    assignedBy: 'Lớp K18-01',
  },
  week: [
    { day: 'T2', minutes: 35, isToday: false },
    { day: 'T3', minutes: 50, isToday: false },
    { day: 'T4', minutes: 20, isToday: false },
    { day: 'T5', minutes: 65, isToday: true },
    { day: 'T6', minutes: 0, isToday: false },
    { day: 'T7', minutes: 0, isToday: false },
    { day: 'CN', minutes: 0, isToday: false },
  ],
  stats: { averageScore: 86, scoreDelta: 4, passed: 12, assigned: 14, hours: 6.5 },
  recent: [
    { id: 'r1', title: 'Đẩy lùi A320', image: MEDIA.scenarios.pushbackA320, score: 92, passed: true },
    { id: 'r2', title: 'Nối towbar', image: MEDIA.scenarios.towbarConnect, score: 88, passed: true },
    { id: 'r3', title: 'Đêm mưa', image: MEDIA.scenarios.nightRain, score: 64, passed: false },
  ],
};

function getOverviewMock(): Promise<HomeOverview> {
  return new Promise((resolve) => window.setTimeout(() => resolve(MOCK), 500));
}

export function useHomeOverview() {
  return useQuery({ queryKey: homeKeys.overview, queryFn: getOverviewMock, staleTime: 60_000 });
}
