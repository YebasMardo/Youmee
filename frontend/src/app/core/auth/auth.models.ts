export type Permission =
  | 'cars:read-all'
  | 'cars:create'
  | 'cars:update'
  | 'cars:delete'
  | 'reservations:read-all'
  | 'reservations:update'
  | 'reservations:delete'
  | 'users:manage'
  | 'messages:manage';

export type Role = 'USER' | 'ADMIN';

export interface AuthUser {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: Role;
  permissions: Permission[];
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
}

export interface RegisterPayload {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}
