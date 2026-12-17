/** A message sent from the public contact form. */
export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  carSlug: string | null;
  isRead: boolean;
  createdAt: string;
}
