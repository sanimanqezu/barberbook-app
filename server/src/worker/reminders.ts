import { Appointment, NO_SHOW_GRACE_DAYS } from '../models/Appointment';
import { Client } from '../models/Client';
import { emailReminder, emailNoShow } from '../lib/emails';

const MINUTE = 60000;
const NO_SHOW_AFTER_MIN = 20; // auto no-show this long after the slot

const ctxFor = async (appt: any) => {
  const client = await Client.findById(appt.client);
  return client
    ? {
        to: client.email || '',
        name: client.fullName,
        service: appt.serviceName,
        barber: appt.barber,
        date: appt.date,
        client,
      }
    : null;
};

const tick = async () => {
  const now = Date.now();
  // Look at today's booked appointments around now.
  const window = await Appointment.find({
    status: 'Booked',
    date: { $gte: new Date(now - 60 * MINUTE), $lte: new Date(now + 70 * MINUTE) },
  });

  for (const appt of window) {
    const minsLeft = (new Date(appt.date).getTime() - now) / MINUTE;
    const ctx = await ctxFor(appt);
    if (!ctx) continue;

    // Timed reminders, each in its own band so a late booking isn't spammed.
    if (minsLeft <= 60 && minsLeft > 30 && !appt.reminders.sent60) {
      await emailReminder(ctx, 60).catch(() => {});
      appt.reminders.sent60 = true;
      await appt.save();
    } else if (minsLeft <= 30 && minsLeft > 15 && !appt.reminders.sent30) {
      await emailReminder(ctx, 30).catch(() => {});
      appt.reminders.sent30 = true;
      await appt.save();
    } else if (minsLeft <= 15 && minsLeft > 0 && !appt.reminders.sent15) {
      await emailReminder(ctx, 15).catch(() => {});
      appt.reminders.sent15 = true;
      await appt.save();
    } else if (minsLeft < -NO_SHOW_AFTER_MIN) {
      // Slot passed and still Booked -> auto no-show.
      appt.status = 'No-show';
      appt.deposit.status = 'Forfeited';
      await appt.save();
      ctx.client.noShowCount += 1;
      ctx.client.excludedUntil = new Date(
        new Date(appt.date).getTime() + NO_SHOW_GRACE_DAYS * 86400000
      );
      await ctx.client.save();
      await emailNoShow(ctx).catch(() => {});
    }
  }
};

export const startReminderWorker = () => {
  const run = () => tick().catch((e) => console.error('reminder tick error:', e));
  run();
  setInterval(run, MINUTE);
  console.log('⏰ Reminder worker started (every 60s): emails at T-60/30/15, auto no-show after slot');
};
