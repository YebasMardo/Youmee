import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Car } from './car.entity';

@Entity('car_images')
export class CarImage {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index()
  @Column({ name: 'car_id' })
  carId!: number;

  @ManyToOne(() => Car, (c) => c.images, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'car_id' })
  car?: Car;

  /** File name inside <UPLOAD_DIR>/cars/<carId>/ */
  @Column({ length: 255 })
  filename!: string;

  @Column({ type: 'int', default: 0 })
  position!: number;

  @Column({ name: 'is_primary', default: false })
  isPrimary!: boolean;

  @CreateDateColumn({ name: 'created_at' }) createdAt!: Date;
}
