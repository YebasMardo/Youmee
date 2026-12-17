import { Role } from '../users/entities/user.entity';

export const PERMISSIONS = [
  'cars:read-all',
  'cars:create',
  'cars:update',
  'cars:delete',
  'reservations:read-all',
  'reservations:update',
  'reservations:delete',
  'users:manage',
  'messages:manage',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/** Role -> permissions. Adding a role later only means adding a line here. */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  [Role.USER]: [],
  [Role.ADMIN]: PERMISSIONS,
};
