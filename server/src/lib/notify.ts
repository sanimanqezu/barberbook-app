import { Notification, NotiAudience } from '../models/Notification';

/** Drop an in-app notification. Never throws — notifications are best-effort. */
export const notify = (
  audience: NotiAudience,
  recipient: string | null,
  title: string,
  body: string,
  meta: Record<string, unknown> = {}
) =>
  Notification.create({ audience, recipient, title, body, meta }).catch(() => null);

export const notifyClient = (clientId: string, title: string, body: string, meta?: Record<string, unknown>) =>
  notify('client', clientId, title, body, meta);

export const notifyBarber = (barberId: string, title: string, body: string, meta?: Record<string, unknown>) =>
  notify('barber', barberId, title, body, meta);

/** Shared manager inbox (no specific recipient). */
export const notifyAdmin = (title: string, body: string, meta?: Record<string, unknown>) =>
  notify('admin', null, title, body, meta);
