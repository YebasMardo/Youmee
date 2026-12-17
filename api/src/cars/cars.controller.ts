import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/decorators/auth.decorators';
import { CarsService } from './cars.service';
import { ListCarsDto } from './dto/car.dto';

/** Public catalogue: only active cars. */
@ApiTags('cars')
@Controller('cars')
export class CarsController {
  constructor(private readonly cars: CarsService) {}

  @Public()
  @Get()
  list(@Query() filters: ListCarsDto) {
    return this.cars.list(filters, { includeInactive: false });
  }

  @Public()
  @Get(':slug')
  get(@Param('slug') slug: string) {
    return this.cars.findBySlug(slug);
  }
}
