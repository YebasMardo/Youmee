import { Role } from '@core/auth/auth.models';

export const ROLES: Role[] = ['USER', 'ADMIN'];

export const ROLE_LABELS: Record<Role, string> = {
  USER: 'Client',
  ADMIN: 'Administrateur',
};

export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
