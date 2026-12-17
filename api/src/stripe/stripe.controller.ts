import {
  BadRequestException,
  Controller,
  Headers,
  HttpCode,
  Post,
  Req,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import type { Request } from 'express';
import { Public } from '../auth/decorators/auth.decorators';
import { PaymentsService } from './payments.service';
import { StripeService } from './stripe.service';

/** Called by Stripe, not by the front: no JWT, authenticated by the payload signature. */
@ApiExcludeController()
@Controller('stripe')
export class StripeController {
  constructor(
    private readonly stripe: StripeService,
    private readonly payments: PaymentsService,
  ) {}

  @Public()
  @SkipThrottle()
  @Post('webhook')
  @HttpCode(200)
  async webhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature?: string,
  ) {
    if (!req.rawBody || !signature)
      throw new BadRequestException('Missing signature.');
    let event;
    try {
      event = this.stripe.constructEvent(req.rawBody, signature);
    } catch {
      throw new BadRequestException('Invalid signature.');
    }
    // an error here is a 500: Stripe retries the delivery for up to 3 days
    await this.payments.handleEvent(event);
    return { received: true };
  }
}
