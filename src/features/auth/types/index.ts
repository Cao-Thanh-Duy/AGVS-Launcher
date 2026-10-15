// Tạm định nghĩa tay cho tới khi có openapi.yaml chính thức (task 0.3) — khi đó lấy từ Schema<'...'> như AGVS_Web
export interface LoginRequest {
  username: string;
  password: string;
}

export interface Session {
  userId: string;
  username: string;
  fullName: string;
  role: 'Trainee';
  className: string;
}
