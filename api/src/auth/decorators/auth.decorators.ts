import {
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import type { Role } from '../../users/entities/user.entity';
import type { Permission } from '../permissions';

export const IS_PUBLIC = 'isPublic';
export const PERMISSIONS_KEY = 'permissions';

/** Route open to everyone (skips the JWT guard). */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Route requires ALL the listed permissions. */
export const RequirePermissions = (...permissions: Permission[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);

export interface JwtPayload {
  sub: number;
  email: string;
  role: Role;
  sid: string; // session id, lets logout revoke only the current device
}

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) =>
    ctx.switchToHttp().getRequest<{ user: JwtPayload }>().user,
);
