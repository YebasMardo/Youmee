import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { decimal } from '../../common/helpers';
import { Car } from '../../cars/entities/car.entity';
import { User } from '../../users/entities/user.entity';

export enum ReservationStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED',
}

export enum RateType {
  DAY = 'DAY',
  HOUR = 'HOUR',
}

/** Statuses that block the car for the period. */
export const BLOCKING_STATUSES = [
  ReservationStatus.PENDING,
  ReservationStatus.CONFIRMED,
];

/**
 * A reservation holds its car while it is paid (CONFIRMED) or while its payment is still
 * possible (PENDING inside its hold window). An unpaid hold that ran out frees the car.
 * Two flavours of the same rule: query-builder properties, and raw SQL.
 */
export const HOLDS_CAR =
  "(r.status = 'CONFIRMED' OR (r.status = 'PENDING' AND (r.holdExpiresAt IS NULL OR r.holdExpiresAt > now())))";
export const HOLDS_CAR_RAW =
  "(r.status = 'CONFIRMED' OR (r.status = 'PENDING' AND (r.hold_expires_at IS NULL OR r.hold_expires_at > now())))";

@Entity('reservations')
@Index(['carId', 'startAt', 'endAt'])
export class Reservation {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'car_id' })
  carId!: number;

  @ManyToOne(() => Car, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'car_id' })
  car?: Car;

  @Index()
  @Column({ name: 'user_id' })
  userId!: number;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ name: 'start_at', type: 'timestamptz' })
  startAt!: Date;

  @Column({ name: 'end_at', type: 'timestamptz' })
  endAt!: Date;

  @Column({ name: 'with_driver', default: false })
  withDriver!: boolean;

  @Column({ name: 'rate_type', type: 'varchar', length: 10 })
  rateType!: RateType;

  @Column({ name: 'delivery_location', length: 255 })
  deliveryLocation!: string;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  /** Price of one day / hour at booking time (car prices may change later). */
  @Column({
    name: 'unit_price',
    type: 'numeric',
    precision: 10,
    scale: 2,
    transformer: decimal,
  })
  unitPrice!: number;

  @Column({
    name: 'total_price',
    type: 'numeric',
    precision: 12,
    scale: 2,
    transformer: decimal,
  })
  totalPrice!: number;

  @Column({ type: 'varchar', length: 20, default: ReservationStatus.PENDING })
  status!: ReservationStatus;

  /** Stripe Checkout session / payment intent (never sent to clients). */
  @Index({ unique: true, where: '"stripe_session_id" IS NOT NULL' })
  @Column({
    name: 'stripe_session_id',
    type: 'varchar',
    length: 255,
    nullable: true,
    select: false,
  })
  stripeSessionId!: string | null;

  @Column({
    name: 'stripe_payment_intent_id',
    type: 'varchar',
    length: 255,
    nullable: true,
    select: false,
  })
  stripePaymentIntentId!: string | null;

  @Column({ name: 'paid_at', type: 'timestamptz', nullable: true })
  paidAt!: Date | null;

  /** Until when an unpaid reservation keeps the car (null = no limit, legacy rows). */
  @Column({ name: 'hold_expires_at', type: 'timestamptz', nullable: true })
  holdExpiresAt!: Date | null;

  @CreateDateColumn({ name: 'created_at' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt!: Date;
}
