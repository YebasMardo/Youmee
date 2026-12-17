import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AuthService, ClientMeta } from './auth.service';
import { CurrentUser, Public } from './decorators/auth.decorators';
import type { JwtPayload } from './decorators/auth.decorators';
import {
  ChangePasswordDto,
  DeleteAccountDto,
  LoginDto,
  RegisterDto,
  UpdateProfileDto,
} from './dto/auth.dto';
import { OriginGuard } from './guards/origin.guard';

const COOKIE = 'refresh_token';

const clientMeta = (req: Request): ClientMeta => ({
  userAgent: req.headers['user-agent']?.slice(0, 255) ?? null,
  ip: req.ip ?? null,
});

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } }) // 5 attempts / minute / IP
  @Post('login')
  @HttpCode(200)
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { accessToken, refreshToken, user } = await this.auth.login(
      dto.email,
      dto.password,
      clientMeta(req),
    );
    this.setCookie(res, refreshToken);
    return { accessToken, user }; // the refresh token never appears in the JSON
  }

  @Public()
  @UseGuards(OriginGuard) // CSRF defence: only our front may use the cookie
  @Post('refresh')
  @HttpCode(200)
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { accessToken, refreshToken, user } = await this.auth.refresh(
      (req.cookies as Record<string, string> | undefined)?.[COOKIE],
    );
    this.setCookie(res, refreshToken);
    return { accessToken, user };
  }

  @ApiBearerAuth()
  @Post('logout')
  @HttpCode(204)
  async logout(
    @CurrentUser() user: JwtPayload,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.auth.logout(user.sid);
    res.clearCookie(COOKIE, { path: '/api/auth' });
  }

  @ApiBearerAuth()
  @Patch('password')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(204)
  async changePassword(
    @CurrentUser() user: JwtPayload,
    @Body() dto: ChangePasswordDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.auth.changePassword(
      user.sub,
      dto.currentPassword,
      dto.newPassword,
    );
    res.clearCookie(COOKIE, { path: '/api/auth' }); // all sessions revoked: log in again
  }

  @ApiBearerAuth()
  @Post('logout-all')
  @HttpCode(204)
  async logoutAll(
    @CurrentUser() user: JwtPayload,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.auth.revokeAll(user.sub); // every device, this one included
    res.clearCookie(COOKIE, { path: '/api/auth' });
  }

  @ApiBearerAuth()
  @Get('me')
  me(@CurrentUser() user: JwtPayload) {
    return this.auth.me(user.sub);
  }

  @ApiBearerAuth()
  @Patch('me')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  updateProfile(
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.auth.updateProfile(user.sub, dto);
  }

  /** Account deletion (anonymisation), confirmed with the password. */
  @ApiBearerAuth()
  @Delete('me')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(204)
  async deleteAccount(
    @CurrentUser() user: JwtPayload,
    @Body() dto: DeleteAccountDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.auth.deleteAccount(user.sub, dto.password);
    res.clearCookie(COOKIE, { path: '/api/auth' });
  }

  private setCookie(res: Response, token: string) {
    res.cookie(COOKIE, token, {
      httpOnly: true, // invisible to JavaScript (anti-XSS)
      secure: this.config.get('NODE_ENV') === 'production', // HTTPS only in production
      sameSite: 'lax', // limits CSRF
      path: '/api/auth', // only sent to auth routes
      maxAge: Number(this.config.getOrThrow('JWT_REFRESH_TTL_S')) * 1000,
    });
  }
}
