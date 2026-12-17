import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

/**
 * CSRF defence on top of SameSite: a request relying on the refresh cookie
 * must come from our front. Browsers always send `Origin` on a POST.
 */
@Injectable()
export class OriginGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<Request>();
    if (req.headers.origin === this.config.getOrThrow('CORS_ORIGIN'))
      return true;
    throw new ForbiddenException('Origin not allowed.');
  }
}
