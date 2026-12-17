import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { In, IsNull, MoreThan, Repository } from 'typeorm';
import { Session } from '../auth/entities/session.entity';
import { hashPassword } from '../auth/password';
import { paginated } from '../common/helpers';
import {
  BLOCKING_STATUSES,
  Reservation,
} from '../reservations/entities/reservation.entity';
import { ListUsersDto, UpdateUserDto } from './dto/user.dto';
import { Role, User } from './entities/user.entity';

@Injectable()
export class UsersService implements OnModuleInit {
  constructor(
    @InjectRepository(User) private readonly repo: Repository<User>,
    @InjectRepository(Session) private readonly sessions: Repository<Session>,
    @InjectRepository(Reservation)
    private readonly reservations: Repository<Reservation>,
    private readonly config: ConfigService,
  ) {}

  /** Creates the initial admin account if it does not exist. */
  async onModuleInit() {
    const email = this.config.getOrThrow<string>('ADMIN_EMAIL').toLowerCase();
    if (await this.emailExists(email)) return;
    await this.repo.save(
      this.repo.create({
        email,
        firstName: 'Admin',
        lastName: 'Youmee',
        phone: null,
        role: Role.ADMIN,
        passwordHash: await hashPassword(
          this.config.getOrThrow<string>('ADMIN_PASSWORD'),
        ),
      }),
    );
  }

  emailExists(email: string): Promise<boolean> {
    return this.repo.existsBy({ email: email.toLowerCase() });
  }

  findById(id: number) {
    return this.repo.findOneBy({ id });
  }

  findByEmailWithSecrets(email: string) {
    return this.repo
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.email = :email', { email: email.toLowerCase() })
      .getOne();
  }

  findByIdWithSecrets(id: number) {
    return this.repo
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.id = :id', { id })
      .getOne();
  }

  create(data: Partial<User>) {
    return this.repo.save(this.repo.create(data));
  }

  setPassword(id: number, passwordHash: string) {
    return this.repo.update(id, { passwordHash });
  }

  // ---- own account ----------------------------------------------------

  /** Only the fields present in `patch` change (phone: null clears it). */
  async updateProfile(
    id: number,
    patch: {
      firstName?: string;
      lastName?: string;
      phone?: string | null;
      email?: string;
    },
  ) {
    await this.repo.update(id, patch);
    return this.getOne(id);
  }

  /**
   * Deletes the account the safe way: the row is anonymised, not removed, because
   * reservations keep their history (and the foreign key forbids deleting it).
   * Refused while the user still has upcoming reservations.
   */
  async deleteAccount(id: number) {
    const upcoming = await this.reservations.existsBy({
      userId: id,
      status: In(BLOCKING_STATUSES),
      endAt: MoreThan(new Date()),
    });
    if (upcoming)
      throw new ConflictException(
        'Annulez vos réservations en cours avant de supprimer votre compte.',
      );
    await this.repo.update(id, {
      email: `deleted-${id}@deleted.invalid`,
      firstName: 'Compte',
      lastName: 'supprimé',
      phone: null,
      isActive: false,
      passwordHash: await hashPassword(randomUUID()), // unusable password
    });
    await this.sessions.update(
      { userId: id, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  // ---- admin ----------------------------------------------------------

  async list(f: ListUsersDto) {
    const qb = this.repo.createQueryBuilder('u').orderBy('u.createdAt', 'DESC');
    if (f.role) qb.andWhere('u.role = :role', { role: f.role });
    if (f.isActive !== undefined)
      qb.andWhere('u.isActive = :active', { active: f.isActive });
    if (f.q)
      qb.andWhere(
        "(u.email ILIKE :q OR (u.firstName || ' ' || u.lastName) ILIKE :q)",
        { q: `%${f.q}%` },
      );
    const [data, total] = await qb
      .skip((f.page - 1) * f.limit)
      .take(f.limit)
      .getManyAndCount();
    return paginated(data, total, f.page, f.limit);
  }

  async getOne(id: number) {
    const user = await this.repo.findOneBy({ id });
    if (!user) throw new NotFoundException(`User ${id} not found.`);
    return user;
  }

  async update(adminId: number, id: number, dto: UpdateUserDto) {
    if (adminId === id)
      throw new BadRequestException(
        'You cannot change your own role or deactivate yourself.',
      );
    await this.getOne(id);
    await this.repo.update(id, dto);
    // a deactivated user must not keep any live session
    if (dto.isActive === false)
      await this.sessions.update(
        { userId: id, revokedAt: IsNull() },
        { revokedAt: new Date() },
      );
    return this.getOne(id);
  }
}
