import { Request, Response } from 'express';
import { AuthedRequest } from '../middleware/auth';
import { Barber, publicBarber } from '../models/Barber';
import { Appointment, NO_SHOW_GRACE_DAYS } from '../models/Appointment';
import { Client, last5, deactivateIfVisitDone } from '../models/Client';
import { Notification } from '../models/Notification';
import { Unavailability, startOfDay } from '../models/Unavailability';
import { issueStaffToken } from '../lib/token';
import { isLocked, recordFailure, clearFailures } from '../lib/rateLimit';
import { dayRange } from '../lib/queue';
import { notifyAdmin, notifyClient } from '../lib/notify';
import { emailNoShow } from '../lib/emails';

const fmtDay = (d: Date | string) =>
  new Date(d).toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long' });

// GET /api/barbers?date=ISO   (public) -> active barbers, optionally excluding
// any who have marked that day off. Used by the booking + reassign pickers.
export const listPublicBarbers = async (req: Request, res: Response) => {
  const barbers = await Barber.find({ active: true }).sort({ name: 1 });
  let offIds = new Set<string>();
  if (req.query.date) {
    const day = startOfDay(String(req.query.date));
    const offs = await Unavailability.find({ day });
    offIds = new Set(offs.map((o) => String(o.barber)));
  }
  res.json(
    barbers
      .filter((b) => !offIds.has(b.id))
      .map((b) => ({ id: b.id, name: b.name }))
  );
};

// POST /api/barber/login   { identifier, pin }
//   identifier = email OR phone;  pin = last 5 digits of phone (dev scheme).
export const login = async (req: Request, res: Response) => {
  const identifier = String(req.body.identifier ?? '').trim();
  const pin = String(req.body.pin ?? '');
  const key = `barber-login:${identifier.toLowerCase()}`;
  if (isLocked(key)) {
    return res.status(429).json({ message: 'Too many attempts. Try again in 15 minutes.' });
  }
  if (!identifier || !pin) {
    return res.status(400).json({ message: 'Email or phone and PIN are required' });
  }

  const idLower = identifier.toLowerCase();
  const idLast5 = last5(identifier);
  const barbers = await Barber.find({ active: true });
  const barber = barbers.find(
    (b) =>
      b.email === idLower ||
      b.phone === identifier ||
      (idLast5.length === 5 && last5(b.phone) === idLast5)
  );

  if (!barber || last5(barber.phone) !== pin) {
    recordFailure(key);
    return res.status(401).json({ message: 'Email/phone or PIN is incorrect' });
  }
  clearFailures(key);
  res.json({ token: issueStaffToken(barber.id), barber: publicBarber(barber) });
};

// GET /api/barber/me
export const me = async (req: AuthedRequest, res: Response) => {
  const barber = await Barber.findById(req.barberId);
  if (!barber || !barber.active) return res.status(404).json({ message: 'Barber not found' });
  res.json(publicBarber(barber));
};

// GET /api/barber/queue  -> today's Booked cuts assigned to THIS barber
export const myQueue = async (req: AuthedRequest, res: Response) => {
  const { start, end } = dayRange();
  const queue = await Appointment.find({
    barberId: req.barberId,
    status: 'Booked',
    date: { $gte: start, $lte: end },
  })
    .populate('client', 'fullName phone')
    .sort({ date: 1 });
  res.json(queue.map((a, i) => ({ ...a.toObject(), position: i + 1 })));
};

// GET /api/barber/appointments  -> this barber's full history (recent first)
export const myAppointments = async (req: AuthedRequest, res: Response) => {
  const appts = await Appointment.find({ barberId: req.barberId })
    .populate('client', 'fullName phone')
    .sort({ date: -1 })
    .limit(200);
  res.json(appts);
};

// GET /api/barber/clients  -> the distinct clients this barber has served
export const myClients = async (req: AuthedRequest, res: Response) => {
  const appts = await Appointment.find({ barberId: req.barberId })
    .populate('client', 'fullName phone email')
    .sort({ date: -1 });
  const seen = new Map<string, any>();
  for (const a of appts) {
    const c: any = a.client;
    if (!c) continue;
    const id = String(c._id);
    if (!seen.has(id)) {
      seen.set(id, { id, fullName: c.fullName, phone: c.phone, email: c.email, visits: 0, lastSeen: a.date });
    }
    seen.get(id).visits += 1;
  }
  res.json([...seen.values()]);
};

// GET /api/barber/notifications
export const listNotifications = async (req: AuthedRequest, res: Response) => {
  const items = await Notification.find({ audience: 'barber', recipient: req.barberId })
    .sort({ createdAt: -1 })
    .limit(50);
  res.json(items);
};

// POST /api/barber/notifications/read   { id? }   (no id = mark all read)
export const markRead = async (req: AuthedRequest, res: Response) => {
  const filter: Record<string, unknown> = { audience: 'barber', recipient: req.barberId };
  if (req.body?.id) filter._id = req.body.id;
  await Notification.updateMany(filter, { $set: { read: true } });
  res.json({ ok: true });
};

// POST /api/barber/day-off   { date, reason? }
// The barber has already confirmed in the UI. This records the day off, flags
// every affected booking, alerts the manager, and notifies each customer.
export const dayOff = async (req: AuthedRequest, res: Response) => {
  try {
    const { date, reason } = req.body;
    if (!date) return res.status(400).json({ message: 'Pick the day you will be off' });
    const barber = await Barber.findById(req.barberId);
    if (!barber) return res.status(404).json({ message: 'Barber not found' });

    const day = startOfDay(date);
    await Unavailability.findOneAndUpdate(
      { barber: barber.id, day },
      { barber: barber.id, barberName: barber.name, day, reason: String(reason || '').trim() },
      { upsert: true, new: true }
    );

    const dayEnd = new Date(day);
    dayEnd.setHours(23, 59, 59, 999);
    const affected = await Appointment.find({
      barberId: barber.id,
      status: 'Booked',
      date: { $gte: day, $lte: dayEnd },
    });

    await Appointment.updateMany(
      { _id: { $in: affected.map((a) => a._id) } },
      { $set: { needsReassign: true } }
    );

    for (const a of affected) {
      notifyClient(String(a.client), 'Your barber is unavailable',
        `${barber.name} won't be in on ${fmtDay(day)}. Open My Bookings to pick another barber or reschedule.`,
        { kind: 'barber-off', appointmentId: a.id });
    }

    const n = affected.length;
    notifyAdmin(`${barber.name} marked a day off`,
      `${barber.name} is off on ${fmtDay(day)}${reason ? ` (${String(reason).trim()})` : ''}. ${n} booking${n === 1 ? '' : 's'} need${n === 1 ? 's' : ''} reassigning.`,
      { kind: 'day-off', barberId: barber.id, day });

    res.status(201).json({ ok: true, affected: affected.length, day });
  } catch (err: any) {
    res.status(400).json({ message: err.message || 'Could not submit day off' });
  }
};

// GET /api/barber/day-offs  -> this barber's upcoming days off
export const myDayOffs = async (req: AuthedRequest, res: Response) => {
  const today = startOfDay(new Date());
  const items = await Unavailability.find({ barber: req.barberId, day: { $gte: today } }).sort({ day: 1 });
  res.json(items);
};

// PUT /api/barber/appointments/:id/complete   (scoped to this barber)
export const completeOwn = async (req: AuthedRequest, res: Response) => {
  const appt = await Appointment.findOne({ _id: req.params.id, barberId: req.barberId });
  if (!appt) return res.status(404).json({ message: 'Appointment not found' });
  appt.status = 'Completed';
  await appt.save();
  await deactivateIfVisitDone(appt.client);
  res.json(appt);
};

// PUT /api/barber/appointments/:id/no-show   (scoped to this barber)
export const noShowOwn = async (req: AuthedRequest, res: Response) => {
  const appt = await Appointment.findOne({ _id: req.params.id, barberId: req.barberId });
  if (!appt) return res.status(404).json({ message: 'Appointment not found' });

  appt.status = 'No-show';
  appt.deposit.status = 'Forfeited';
  await appt.save();

  const client = await Client.findById(appt.client);
  if (client) {
    client.noShowCount += 1;
    client.excludedUntil = new Date(new Date(appt.date).getTime() + NO_SHOW_GRACE_DAYS * 86400000);
    await client.save();
    emailNoShow({ to: client.email || '', name: client.fullName, service: appt.serviceName, barber: appt.barber, date: appt.date }).catch(() => {});
  }
  res.json(appt);
};
