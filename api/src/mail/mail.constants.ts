export const MAIL_QUEUE = 'mail';
export const SEND_EMAIL_JOB = 'send-email';

export type EmailTemplate =
  | 'welcome'
  | 'new-user-alert'
  | 'contact-message'
  | 'reservation-admin-alert'
  | 'reservation-confirmed'
  | 'reservation-cancelled'
  | 'reservation-completed';

/** Everything the worker needs to deliver one email (kept small and serialisable). */
export interface SendEmailJob {
  to: string;
  subject: string;
  template: EmailTemplate;
  context: Record<string, unknown>;
}
