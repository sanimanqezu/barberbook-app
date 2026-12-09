import { sendEmail } from '../integrations/integrationClient';

const SHOP = process.env.SHOP_NAME || 'BarberBook';
const APP_URL = process.env.APP_BASE_URL || 'http://localhost:5173';

const fmt = (d: Date) =>
  new Date(d).toLocaleString('en-ZA', { dateStyle: 'full', timeStyle: 'short' });

const shell = (title: string, body: string) => `
  <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;border:1px solid #eee;border-radius:12px;overflow:hidden">
    <div style="background:#1f2937;color:#fff;padding:18px 22px">
      <div style="font-size:20px;font-weight:bold">💈 ${SHOP}</div>
    </div>
    <div style="padding:22px;color:#111">
      <h2 style="margin:0 0 10px;font-size:18px">${title}</h2>
      ${body}
      <p style="margin-top:22px"><a href="${APP_URL}" style="background:#d97706;color:#fff;text-decoration:none;padding:10px 16px;border-radius:8px;display:inline-block">Open ${SHOP}</a></p>
    </div>
    <div style="padding:14px 22px;background:#fafafa;color:#888;font-size:12px">You received this because you booked at ${SHOP}.</div>
  </div>`;

interface Ctx {
  to: string;
  name: string;
  service: string;
  barber: string;
  date: Date;
}

export const emailBookingConfirmed = (c: Ctx) =>
  sendEmail({
    to: c.to,
    subject: `Booking confirmed — ${c.service} at ${SHOP}`,
    html: shell(
      `You're booked, ${c.name}! ✂️`,
      `<p>Your <b>${c.service}</b> with <b>${c.barber}</b> is confirmed for:</p>
       <p style="font-size:16px"><b>${fmt(c.date)}</b></p>
       <p>Your R30 deposit is paid. Please arrive on time — if you no-show, the deposit is forfeited and you'll be removed from the queue.</p>`
    ),
  });

export const emailReminder = (c: Ctx, minutes: number) => {
  const canReschedule = minutes <= 15;
  return sendEmail({
    to: c.to,
    subject: `Reminder: your ${c.service} is in ${minutes} minutes`,
    html: shell(
      `See you soon, ${c.name}! ⏰`,
      `<p>Your <b>${c.service}</b> with <b>${c.barber}</b> is in <b>${minutes} minutes</b> (${fmt(c.date)}).</p>
       ${canReschedule
         ? `<p>Running late? You can still <b>reschedule</b> from your booking page now.</p>`
         : `<p>We'll see you at the chair.</p>`}`
    ),
  });
};

export const emailNoShow = (c: Ctx) =>
  sendEmail({
    to: c.to,
    subject: `Missed appointment at ${SHOP}`,
    html: shell(
      `We missed you, ${c.name}`,
      `<p>You didn't make your <b>${c.service}</b> on ${fmt(c.date)}, so your R30 deposit was forfeited and you were removed from today's queue.</p>
       <p>No hard feelings — you can <b>reschedule within 3 days</b> from your booking page.</p>`
    ),
  });
