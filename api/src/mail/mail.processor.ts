import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { MAIL_QUEUE, SEND_EMAIL_JOB, SendEmailJob } from './mail.constants';
import { MailRenderer } from './mail.renderer';
import { MailTransport } from './mail.transport';

/** The worker: renders the template and delivers it. Failures are rethrown so BullMQ retries. */
@Processor(MAIL_QUEUE)
export class MailProcessor extends WorkerHost {
  private readonly logger = new Logger(MailProcessor.name);

  constructor(
    private readonly renderer: MailRenderer,
    private readonly transport: MailTransport,
  ) {
    super();
  }

  async process(job: Job<SendEmailJob>) {
    if (job.name !== SEND_EMAIL_JOB) return; // unknown job: nothing to do
    const { to, subject, template, context } = job.data;
    // log ids and names, never the payload (it holds personal data)
    this.logger.debug(
      `Job ${job.id}: "${template}" (attempt ${job.attemptsMade + 1})`,
    );
    try {
      const { html, text } = this.renderer.render(template, context);
      const sent = await this.transport.send({ to, subject, html, text });
      if (!sent)
        this.logger.warn(`Job ${job.id} skipped: SMTP is not configured`);
      else this.logger.log(`Job ${job.id}: "${template}" delivered`);
    } catch (error) {
      this.logger.error(`Job ${job.id} failed: ${(error as Error).message}`);
      throw error; // lets BullMQ apply attempts / backoff
    }
  }
}
