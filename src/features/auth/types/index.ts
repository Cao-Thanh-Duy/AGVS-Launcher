// UI dùng mock theo hợp đồng auth; task 1.10 sẽ nối API thật và quản lý token qua Rust.
export interface LoginRequest {
  username: string;
  password: string;
  rememberMe: boolean;
}

export type LauncherRole = 'Trainee' | 'Instructor' | 'Training Manager';

export interface Session {
  user: {
    id: string;
    username: string;
    fullName: string;
    role: LauncherRole;
    className?: string;
    mustChangePassword: boolean;
  };
}
