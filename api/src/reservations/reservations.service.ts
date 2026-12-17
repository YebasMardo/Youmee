import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { CarImagesService } from '../cars/car-images.service';
import { Car } from '../cars/entities/car.entity';
import { paginated } from '../common/helpers';
import {
  DomainEvent,
  ReservationStatusChangedEvent,
} from '../events/domain.events';
import type { JwtPayload } from '../auth/decorators/auth.decorators';
import { ROLE_PERMISSIONS } from '../auth/permissions';
import { PaymentsService } from '../stripe/payments.service';
import {
  CreateReservationDto,
  ListReservationsDto,
  QuoteDto,
  UpdateMyReservationDto,
  UpdateReservationDto,
} from './dto/reservation.dto';
import {
  BLOCKING_STATUSES,
  HOLDS_CAR,
  Reservation,
  ReservationStatus,
} from './entities/reservation.entity';
import { computePrice } from './pricing';

/**
 * Allowed admin transitions; CANCELLED and COMPLETED are final.
 * PENDING -> CONFIRMED is not here on purpose: only a Stripe payment confirms a reservation.
 */
const TRANSITIONS: Record<ReservationStatus, ReservationStatus[]> = {
  [ReservationStatus.PENDING]: [ReservationStatus.CANCELLED],
  [ReservationStatus.CONFIRMED]: [
    ReservationStatus.COMPLETED,
    ReservationStatus.CANCELLED,
  ],
  [ReservationStatus.CANCELLED]: [],
  [ReservationStatus.COMPLETED]: [],
};

@Injectable()
export class ReservationsService {
  private readonly logger = new Logger(ReservationsService.name);

  constructor(
    @InjectRepository(Reservation)
    private readonly repo: Repository<Reservation>,
    @InjectRepository(Car) private readonly cars: Repository<Car>,
    private readonly dataSource: DataSource,
    private readonly images: CarImagesService,
    private readonly events: EventEmitter2,
    private readonly payments: PaymentsService,
  ) {}

  /** Price preview, no side effect. */
  async quote(dto: QuoteDto) {
    const car = await this.cars.findOneBy({ id: dto.carId, isActive: true });
    if (!car) throw new NotFoundException('Car not found.');
    return { ...dto, ...computePrice(car, dto) };
  }

  async create(userId: number, dto: CreateReservationDto) {
    if (dto.startAt.getTime() < Date.now() - 60_000)
      throw new BadRequestException('startAt cannot be in the past.');
    const id = await this.dataSource.transaction(async (m) => {
      // lock the car row: two simultaneous bookings of the same car are serialised
      const car = await m.findOne(Car, {
        where: { id: dto.carId, isActive: true },
        lock: { mode: 'pessimistic_write' },
      });
      if (!car) throw new NotFoundException('Car not found.');
      const price = computePrice(car, dto); // also validates driver / rate rules
      const overlap = await m
        .createQueryBuilder(Reservation, 'r')
        .where('r.carId = :carId', { carId: car.id })
        .andWhere(HOLDS_CAR)
        .andWhere('r.startAt < :end AND r.endAt > :start', {
          start: dto.startAt,
          end: dto.endAt,
        })
        .getExists();
      if (overlap)
        throw new ConflictException(
          'This car is already reserved for part of this period.',
        );
      const saved = await m.save(
        m.create(Reservation, {
          carId: car.id,
          userId,
          startAt: dto.startAt,
          endAt: dto.endAt,
          withDriver: dto.withDriver,
          rateType: dto.rateType,
          deliveryLocation: dto.deliveryLocation,
          notes: dto.notes ?? null,
          unitPrice: price.unitPrice,
          totalPrice: price.totalPrice,
          status: ReservationStatus.PENDING,
          // the car is held while the customer pays; the hold ends with the payment page
          holdExpiresAt: this.payments.holdExpiry(),
        }),
      );
      return saved.id;
    });
    this.logger.log(`Reservation #${id} created by user #${userId}`);
    // The car is held, the customer must now pay: the payment confirms the reservation.
    let checkoutUrl: string;
    try {
      checkoutUrl = await this.payments.startCheckout(id);
    } catch (e) {
      await this.repo.update(id, {
        status: ReservationStatus.CANCELLED,
        holdExpiresAt: null,
      }); // no payment page, no hold
      throw e;
    }
    return { ...(await this.getOne(id)), checkoutUrl };
  }

  async mine(userId: number) {
    const rows = await this.repo.find({
      where: { userId },
      relations: { car: { images: true } },
      order: { createdAt: 'DESC' },
    });
    return rows.map((r) => this.present(r));
  }

  /** The owner edits the logistics of an upcoming reservation (never dates, price or status). */
  async updateOwn(userId: number, id: number, dto: UpdateMyReservationDto) {
    const r = await this.repo.findOneBy({ id, userId });
    if (!r) throw new NotFoundException(`Reservation ${id} not found.`);
    if (
      !BLOCKING_STATUSES.includes(r.status) ||
      r.startAt.getTime() <= Date.now()
    )
      throw new ConflictException(
        'Cette réservation ne peut plus être modifiée.',
      );
    await this.repo.update(id, dto);
    return this.getOne(id);
  }

  /** The owner or someone allowed to read all. Others get a 404, not a 403. */
  async findFor(user: JwtPayload, id: number) {
    const r = await this.getOne(id);
    const canReadAll = ROLE_PERMISSIONS[user.role].includes(
      'reservations:read-all',
    );
    if (r.userId !== user.sub && !canReadAll)
      throw new NotFoundException(`Reservation ${id} not found.`);
    return r;
  }

  /** The payment page of one of my unpaid reservations. */
  async checkoutUrl(userId: number, id: number) {
    const r = await this.repo.findOneBy({ id, userId });
    if (!r) throw new NotFoundException(`Reservation ${id} not found.`);
    return { checkoutUrl: await this.payments.resumeCheckout(id) };
  }

  /** Called when the customer returns from Stripe: confirms the booking without waiting for the webhook. */
  async syncPayment(userId: number, id: number) {
    const r = await this.repo.findOneBy({ id, userId });
    if (!r) throw new NotFoundException(`Reservation ${id} not found.`);
    await this.payments.syncPayment(id);
    return this.getOne(id);
  }

  async cancel(userId: number, id: number) {
    const r = await this.repo.findOneBy({ id, userId });
    if (!r) throw new NotFoundException(`Reservation ${id} not found.`);
    if (!BLOCKING_STATUSES.includes(r.status))
      throw new ConflictException(
        `A ${r.status} reservation cannot be cancelled.`,
      );
    if (r.startAt.getTime() <= Date.now())
      throw new BadRequestException(
        'A started reservation cannot be cancelled.',
      );
    await this.payments.release(id); // closes the payment page or refunds
    await this.repo.update(id, {
      status: ReservationStatus.CANCELLED,
      holdExpiresAt: null,
    });
    this.emitStatusChange(id, r.status, ReservationStatus.CANCELLED, 'customer');
    return this.getOne(id);
  }

  // ---- admin ----------------------------------------------------------

  async list(f: ListReservationsDto) {
    const qb = this.repo
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.car', 'c')
      .leftJoinAndSelect('c.images', 'i')
      .leftJoinAndSelect('r.user', 'u')
      .orderBy('r.createdAt', 'DESC');
    if (f.status) qb.andWhere('r.status = :status', { status: f.status });
    if (f.carId) qb.andWhere('r.carId = :carId', { carId: f.carId });
    if (f.userId) qb.andWhere('r.userId = :userId', { userId: f.userId });
    if (f.from) qb.andWhere('r.endAt > :from', { from: f.from });
    if (f.to) qb.andWhere('r.startAt < :to', { to: f.to });
    const [data, total] = await qb
      .skip((f.page - 1) * f.limit)
      .take(f.limit)
      .getManyAndCount();
    return paginated(
      data.map((r) => this.present(r)),
      total,
      f.page,
      f.limit,
    );
  }

  async update(id: number, dto: UpdateReservationDto) {
    const r = await this.getOne(id);
    if (dto.status && dto.status !== r.status) {
      if (!TRANSITIONS[r.status].includes(dto.status))
        throw new ConflictException(
          `Cannot go from ${r.status} to ${dto.status}.`,
        );
    }
    if (dto.status === ReservationStatus.CANCELLED && r.status !== dto.status)
      await this.payments.release(id);
    await this.repo.update(id, dto);
    if (dto.status && dto.status !== r.status)
      this.emitStatusChange(id, r.status, dto.status, 'admin');
    return this.getOne(id);
  }

  async remove(id: number) {
    const res = await this.repo.delete(id);
    if (!res.affected)
      throw new NotFoundException(`Reservation ${id} not found.`);
  }

  private emitStatusChange(
    reservationId: number,
    from: ReservationStatus,
    to: ReservationStatus,
    by: ReservationStatusChangedEvent['by'],
  ) {
    this.events.emit(DomainEvent.RESERVATION_STATUS_CHANGED, {
      reservationId,
      from,
      to,
      by,
    } satisfies ReservationStatusChangedEvent);
  }

  private async getOne(id: number) {
    const r = await this.repo.findOne({
      where: { id },
      relations: { car: { images: true }, user: true },
    });
    if (!r) throw new NotFoundException(`Reservation ${id} not found.`);
    return this.present(r);
  }

  /** The car of a reservation carries its images, with ready-to-use URLs. */
  private present(r: Reservation) {
    return r.car ? { ...r, car: this.images.view(r.car) } : r;
  }
}
