import { z } from 'zod';

export const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  CORS_ORIGIN: z.url().default('http://localhost:4200'),
  DATABASE_URL: z.string().min(1),
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_TTL_S: z.coerce.number().int().positive().default(900),
  JWT_REFRESH_TTL_S: z.coerce.number().int().positive().default(604800),
  UPLOAD_DIR: z.string().default('uploads'),
  ADMIN_EMAIL: z.email(),
  ADMIN_PASSWORD: z.string().min(8),
  // Redis backs the mail queue (BullMQ); db 2 keeps queue keys apart from anything else.
  REDIS_URL: z.string().min(1).default('redis://localhost:6379/2'),
  // Gmail SMTP. Without SMTP_USER / SMTP_PASS emails are skipped (logged), the API still runs.
  SMTP_HOST: z.string().default('smtp.gmail.com'),
  SMTP_PORT: z.coerce.number().int().positive().default(465),
  SMTP_USER: z.string().optional(), // the Gmail address
  SMTP_PASS: z.string().optional(), // a Google "app password" (16 chars), not the account password
  MAIL_FROM_NAME: z.string().default('Youmee'),
  // Stripe Checkout. The webhook secret (whsec_...) comes from the dashboard or `stripe listen`.
  STRIPE_SECRET_KEY: z.string().startsWith('sk_'),
  STRIPE_PUBLISHABLE_KEY: z.string().optional(), // unused by the API (hosted Checkout)
  STRIPE_WEBHOOK_KEY: z.string().startsWith('whsec_'),
  STRIPE_CURRENCY: z.string().length(3).default('mad'),
  MAIL_ADMIN_TO: z.string().optional(), // new-reservation alerts; defaults to ADMIN_EMAIL
});

export type Env = z.infer<typeof envSchema>;

/** Used by ConfigModule: fails at boot with every invalid variable listed. */
export const validateEnv = (raw: Record<string, unknown>): Env => {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success)
    throw new Error(`Invalid environment:\n${z.prettifyError(parsed.error)}`);
  return parsed.data;
};
