import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { decimal } from '../../common/helpers';
import { CarImage } from './car-image.entity';

export enum CarCategory {
  CITADINES = 'CITADINES',
  BERLINES = 'BERLINES',
  SUV = 'SUV',
  VANS = 'VANS',
  MINIBUS = 'MINIBUS',
}

const money = {
  type: 'numeric',
  precision: 10,
  scale: 2,
  transformer: decimal,
} as const;

@Entity('cars')
export class Car {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 255 })
  make!: string;

  @Column({ length: 255 })
  model!: string;

  @Index({ unique: true })
  @Column({ length: 255 })
  slug!: string;

  @Column({ type: 'varchar', length: 20 })
  category!: CarCategory;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ name: 'price_per_day', ...money })
  pricePerDay!: number;

  @Column({ name: 'price_per_hour', ...money })
  pricePerHour!: number;

  /** null = this car is not offered with a driver. */
  @Column({ name: 'price_per_day_with_driver', nullable: true, ...money })
  pricePerDayWithDriver!: number | null;

  @Column({ length: 50 })
  transmission!: string;

  @Column({ name: 'fuel_type', length: 50 })
  fuelType!: string;

  @Column({ type: 'int', nullable: true })
  mileage!: number | null;

  @Column({ type: 'int' })
  year!: number;

  @Column({ name: 'is_active', default: true })
  isActive!: boolean;

  @OneToMany(() => CarImage, (i) => i.car)
  images!: CarImage[];

  @CreateDateColumn({ name: 'created_at' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt!: Date;
}
