import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CarsModule } from '../cars/cars.module';
import { StripeModule } from '../stripe/stripe.module';
import { Car } from '../cars/entities/car.entity';
import { Reservation } from './entities/reservation.entity';
import {
  AdminReservationsController,
  ReservationsController,
} from './reservations.controller';
import { ReservationsService } from './reservations.service';

@Module({
  imports: [TypeOrmModule.forFeature([Reservation, Car]), CarsModule, StripeModule],
  controllers: [ReservationsController, AdminReservationsController],
  providers: [ReservationsService],
})
export class ReservationsModule {}
