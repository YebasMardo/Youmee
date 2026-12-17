import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ContactMessage } from '../contact/entities/contact-message.entity';
import { Reservation } from '../reservations/entities/reservation.entity';
import { User } from '../users/entities/user.entity';
import { MAIL_QUEUE } from './mail.constants';
import { MailListener } from './mail.listener';
import { MailProcessor } from './mail.processor';
import { MailRenderer } from './mail.renderer';
import { MailService } from './mail.service';
import { MailTransport } from './mail.transport';

/** redis://[user:pass@]host:port/db -> ioredis options (BullMQ wants options, not a URL). */
const redisConnection = (url: string) => {
  const u = new URL(url);
  return {
    host: u.hostname,
    port: Number(u.port || 6379),
    username: u.username || undefined,
    password: u.password ? decodeURIComponent(u.password) : undefined,
    db: u.pathname.length > 1 ? Number(u.pathname.slice(1)) : 0,
    tls: u.protocol === 'rediss:' ? {} : undefined,
  };
};

@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: redisConnection(config.getOrThrow<string>('REDIS_URL')),
      }),
    }),
    BullModule.registerQueue({
      name: MAIL_QUEUE,
      defaultJobOptions: {
        attempts: 5,
        backoff: { type: 'exponential', delay: 10_000 }, // 10s, 20s, 40s...
        removeOnComplete: 100, // rolling window kept for debugging
        removeOnFail: false, // failures are always kept
      },
    }),
    TypeOrmModule.forFeature([User, Reservation, ContactMessage]),
  ],
  providers: [
    MailService,
    MailTransport,
    MailRenderer,
    MailProcessor,
    MailListener,
  ],
})
export class MailModule {}
