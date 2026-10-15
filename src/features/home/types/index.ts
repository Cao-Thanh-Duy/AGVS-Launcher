// Tạm định nghĩa tay cho tới khi có openapi.yaml chính thức (task 0.3)
export type Condition = 'day' | 'night' | 'clear' | 'rain' | 'fog';

export interface NextExercise {
  id: string;
  title: string;
  /** Mô tả tuyến/vị trí, vd. "Vị trí 12 → đường lăn A" */
  route: string;
  vehicle: string;
  conditions: Condition[];
  /** ISO date */
  dueAt: string;
  assignedBy: string;
}

export interface DayActivity {
  /** Nhãn ngắn T2…CN */
  day: string;
  minutes: number;
  isToday: boolean;
}

export interface RecentScenario {
  id: string;
  title: string;
  image: string;
  score: number;
  passed: boolean;
}

export interface HomeOverview {
  trainee: { fullName: string; className: string };
  simulator: { version: string; upToDate: boolean };
  next: NextExercise;
  week: DayActivity[];
  stats: { averageScore: number; scoreDelta: number; passed: number; assigned: number; hours: number };
  recent: RecentScenario[];
}
