import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reservation } from '../reservations/entities/reservation.entity';
import { PaymentsService } from './payments.service';
import { StripeController } from './stripe.controller';
import { StripeService } from './stripe.service';

@Module({
  imports: [TypeOrmModule.forFeature([Reservation])],
  controllers: [StripeController],
  providers: [StripeService, PaymentsService],
  exports: [PaymentsService],
})
export class StripeModule {}
