import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  Public,
  RequirePermissions,
} from '../auth/decorators/auth.decorators';
import type { JwtPayload } from '../auth/decorators/auth.decorators';
import {
  CreateReservationDto,
  ListReservationsDto,
  QuoteDto,
  UpdateMyReservationDto,
  UpdateReservationDto,
} from './dto/reservation.dto';
import { ReservationsService } from './reservations.service';

/** Customer side: any logged-in user, scoped to their own reservations. */
@ApiTags('reservations')
@ApiBearerAuth()
@Controller('reservations')
export class ReservationsController {
  constructor(private readonly service: ReservationsService) {}

  @Public()
  @Post('quote')
  @HttpCode(200)
  quote(@Body() dto: QuoteDto) {
    return this.service.quote(dto);
  }

  @Post()
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateReservationDto) {
    return this.service.create(user.sub, dto);
  }

  @Get('me')
  mine(@CurrentUser() user: JwtPayload) {
    return this.service.mine(user.sub);
  }

  @Get(':id')
  get(@CurrentUser() user: JwtPayload, @Param('id', ParseIntPipe) id: number) {
    return this.service.findFor(user, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMyReservationDto,
  ) {
    return this.service.updateOwn(user.sub, id, dto);
  }

  @Post(':id/checkout')
  @HttpCode(200)
  checkout(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.checkoutUrl(user.sub, id);
  }

  @Post(':id/sync-payment')
  @HttpCode(200)
  syncPayment(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.syncPayment(user.sub, id);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  cancel(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.cancel(user.sub, id);
  }
}

/** Back-office: every route needs a permission. */
@ApiTags('admin / reservations')
@ApiBearerAuth()
@Controller('admin/reservations')
export class AdminReservationsController {
  constructor(private readonly service: ReservationsService) {}

  @RequirePermissions('reservations:read-all')
  @Get()
  list(@Query() filters: ListReservationsDto) {
    return this.service.list(filters);
  }

  @RequirePermissions('reservations:update')
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateReservationDto,
  ) {
    return this.service.update(id, dto);
  }

  @RequirePermissions('reservations:delete')
  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
