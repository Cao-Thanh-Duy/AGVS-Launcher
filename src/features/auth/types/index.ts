export interface LoginRequest {
  username: string;
  password: string;
  rememberMe: boolean;
}

export const ROLE_LABEL = {
  TRAINEE: 'Học viên',
  INSTRUCTOR: 'Giảng viên',
  TRAINING_MANAGER: 'Quản lý đào tạo',
} as const;

export type LauncherRole = keyof typeof ROLE_LABEL;

export interface Session {
  user: {
    id: string;
    username: string;
    fullName: string;
    role: LauncherRole;
    email: string | null;
    mustChangePassword: boolean;
  };
}

export interface PasswordChange {
  currentPassword: string;
  newPassword: string;
}
