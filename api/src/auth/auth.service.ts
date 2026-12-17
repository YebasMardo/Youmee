import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomUUID } from 'node:crypto';
import { IsNull, QueryFailedError, Repository } from 'typeorm';
import { DomainEvent, UserRegisteredEvent } from '../events/domain.events';
import { Role, User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import type { JwtPayload } from './decorators/auth.decorators';
import { RegisterDto, UpdateProfileDto } from './dto/auth.dto';
import { Session } from './entities/session.entity';
import { DUMMY_HASH, hashPassword, verifyPassword } from './password';
import { ROLE_PERMISSIONS } from './permissions';

const fingerprint = (token: string) =>
  createHash('sha256').update(token).digest('hex'); // refresh tokens are stored hashed

export interface ClientMeta {
  userAgent: string | null;
  ip: string | null;
}

const publicUser = (u: User) => ({
  id: u.id,
  email: u.email,
  firstName: u.firstName,
  lastName: u.lastName,
  phone: u.phone,
  role: u.role,
  permissions: ROLE_PERMISSIONS[u.role], // lets the front hide what the user cannot do
});

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly events: EventEmitter2,
    @InjectRepository(Session) private readonly sessions: Repository<Session>,
  ) {}

  async register(dto: RegisterDto) {
    if (await this.users.emailExists(dto.email))
      throw new ConflictException('This email is already in use.');
    const { password, phone, ...rest } = dto;
    try {
      const user = await this.users.create({
        ...rest,
        phone: phone ?? null,
        passwordHash: await hashPassword(password),
      });
      this.events.emit(DomainEvent.USER_REGISTERED, {
        userId: user.id,
      } satisfies UserRegisteredEvent);
      return publicUser(user);
    } catch (e) {
      // two simultaneous registrations: the unique index decides
      if (
        e instanceof QueryFailedError &&
        (e.driverError as { code?: string }).code === '23505'
      )
        throw new ConflictException('This email is already in use.');
      throw e;
    }
  }

  async login(email: string, password: string, meta: ClientMeta) {
    const user = await this.users.findByEmailWithSecrets(email);
    const ok = await verifyPassword(
      user?.passwordHash ?? (await DUMMY_HASH),
      password,
    ); // same duration for an unknown account
    if (!user || !ok || !user.isActive)
      throw new UnauthorizedException('Invalid credentials.'); // generic message
    const session = await this.sessions.save(
      this.sessions.create({
        userId: user.id,
        tokenHash: '',
        expiresAt: this.refreshExpiry(),
        revokedAt: null,
        ...meta,
      }),
    );
    return this.issue(user, session);
  }

  async refresh(token: string | undefined) {
    if (!token) throw new UnauthorizedException('No session.');
    let payload: { sub: number; sid: string };
    try {
      payload = await this.jwt.verifyAsync(token, {
        secret: this.config.getOrThrow('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Session expired.');
    }
    const session = await this.sessions.findOneBy({ id: payload.sid });
    if (
      !session ||
      session.userId !== payload.sub ||
      session.revokedAt ||
      session.expiresAt < new Date()
    )
      throw new UnauthorizedException('Invalid session.');
    if (session.tokenHash !== fingerprint(token)) {
      // an already-rotated token is being replayed: assume theft, drop every session
      await this.revokeAll(session.userId);
      throw new UnauthorizedException('Invalid session.');
    }
    const user = await this.users.findById(session.userId);
    if (!user?.isActive) throw new UnauthorizedException('Invalid session.');
    return this.issue(user, session); // rotation of the refresh token
  }

  async logout(sessionId: string) {
    await this.sessions.update(
      { id: sessionId, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  async changePassword(userId: number, current: string, next: string) {
    const user = await this.users.findByIdWithSecrets(userId);
    if (!user || !(await verifyPassword(user.passwordHash, current)))
      throw new BadRequestException('Current password is incorrect.');
    if (current === next)
      throw new BadRequestException(
        'The new password must differ from the current one.',
      );
    await this.users.setPassword(userId, await hashPassword(next));
    await this.revokeAll(userId); // every device must log in again
  }

  /** Changing the email is sensitive: it must be confirmed with the current password. */
  async updateProfile(userId: number, dto: UpdateProfileDto) {
    const { currentPassword, ...patch } = dto;
    if (patch.email) {
      const user = await this.users.findByIdWithSecrets(userId);
      if (!user || !(await verifyPassword(user.passwordHash, currentPassword!)))
        throw new BadRequestException('Mot de passe incorrect.');
      if (
        patch.email !== user.email &&
        (await this.users.emailExists(patch.email))
      )
        throw new ConflictException('Cet email est déjà utilisé.');
    }
    try {
      return publicUser(await this.users.updateProfile(userId, patch));
    } catch (e) {
      if (
        e instanceof QueryFailedError &&
        (e.driverError as { code?: string }).code === '23505'
      )
        throw new ConflictException('Cet email est déjà utilisé.');
      throw e;
    }
  }

  async deleteAccount(userId: number, password: string) {
    const user = await this.users.findByIdWithSecrets(userId);
    if (!user || !(await verifyPassword(user.passwordHash, password)))
      throw new BadRequestException('Mot de passe incorrect.');
    if (user.role === Role.ADMIN)
      throw new ForbiddenException(
        'Un compte administrateur ne peut pas être supprimé ici.',
      );
    await this.users.deleteAccount(userId); // also closes every session
  }

  async me(userId: number) {
    const user = await this.users.findById(userId);
    if (!user?.isActive) throw new UnauthorizedException('Invalid session.');
    return publicUser(user);
  }

  revokeAll(userId: number) {
    return this.sessions.update(
      { userId, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  private refreshExpiry() {
    return new Date(
      Date.now() + Number(this.config.getOrThrow('JWT_REFRESH_TTL_S')) * 1000,
    );
  }

  private async issue(user: User, session: Session) {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      sid: session.id,
    };
    const accessToken = await this.jwt.signAsync(payload, {
      secret: this.config.getOrThrow('JWT_ACCESS_SECRET'),
      expiresIn: Number(this.config.getOrThrow('JWT_ACCESS_TTL_S')),
    });
    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, sid: session.id, jti: randomUUID() },
      {
        secret: this.config.getOrThrow('JWT_REFRESH_SECRET'),
        expiresIn: Number(this.config.getOrThrow('JWT_REFRESH_TTL_S')),
      },
    );
    await this.sessions.update(session.id, {
      tokenHash: fingerprint(refreshToken),
    });
    return { accessToken, refreshToken, user: publicUser(user) };
  }
}
