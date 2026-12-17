import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { join } from 'node:path';
import { createTransport, Transporter } from 'nodemailer';

/** Embedded in every email (cid), so it shows without the recipient loading remote images. */
const LOGO = {
  filename: 'youmee-logo.png',
  path: join(process.cwd(), 'templates', 'emails', 'logo.png'),
  cid: 'youmee-logo',
};

/** Thin wrapper around nodemailer, configured once for Gmail SMTP. */
@Injectable()
export class MailTransport {
  private readonly logger = new Logger(MailTransport.name);
  private readonly transporter: Transporter | null;
  private readonly from: string;

  constructor(config: ConfigService) {
    const user = config.get<string>('SMTP_USER');
    // Google displays app passwords as "abcd efgh ijkl mnop": the spaces are not part of it
    const pass = config.get<string>('SMTP_PASS')?.replace(/\s+/g, '');
    const port = config.getOrThrow<number>('SMTP_PORT');
    this.from = `"${config.getOrThrow<string>('MAIL_FROM_NAME')}" <${user ?? 'no-reply@localhost'}>`;

    if (!user || !pass) {
      this.logger.warn(
        'SMTP_USER / SMTP_PASS are not set: emails will be skipped.',
      );
      this.transporter = null;
      return;
    }
    this.transporter = createTransport({
      host: config.getOrThrow<string>('SMTP_HOST'),
      port,
      secure: port === 465, // implicit TLS on 465, STARTTLS otherwise
      auth: { user, pass },
    });
  }

  get enabled(): boolean {
    return this.transporter !== null;
  }

  /** Throws on failure so the queue can retry. */
  async send(mail: { to: string; subject: string; html: string; text: string }) {
    if (!this.transporter) return false;
    await this.transporter.sendMail({ from: this.from, attachments: [LOGO], ...mail });
    return true;
  }
}
