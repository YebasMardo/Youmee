import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reservation } from '../reservations/entities/reservation.entity';
import { AdminCarsController } from './admin-cars.controller';
import { CarImagesService } from './car-images.service';
import { CarsController } from './cars.controller';
import { CarsService } from './cars.service';
import { CarImage } from './entities/car-image.entity';
import { Car } from './entities/car.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Car, CarImage, Reservation])],
  controllers: [CarsController, AdminCarsController],
  providers: [CarsService, CarImagesService],
  exports: [CarImagesService],
})
export class CarsModule {}
