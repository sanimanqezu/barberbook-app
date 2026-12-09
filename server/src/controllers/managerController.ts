import { Request, Response } from 'express';
import { QueryFilter } from 'mongoose';
import { Appointment, IAppointment, DEPOSIT_AMOUNT, NO_SHOW_GRACE_DAYS } from '../models/Appointment';
import { Client, deactivateIfVisitDone } from '../models/Client';
import { Service } from '../models/Service';
import { Barber, publicBarber } from '../models/Barber';
import { Notification } from '../models/Notification';
import { dayRange } from '../lib/queue';
import { emailNoShow } from '../lib/emails';
import { notifyBarber, notifyClient } from '../lib/notify';
import { resolveBarber } from './bookingController';

const fmtTime = (d: Date | string) =>
  new Date(d).toLocaleString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

// GET /api/manager/stats
export const getStats = async (_req: Request, res: Response) => {
  const { start, end } = dayRange();
  const [totalClients, booked, completedToday, noShowToday, todays] = await Promise.all([
    Client.countDocuments(),
    Appointment.countDocuments({ status: 'Booked' }),
    Appointment.countDocuments({ status: 'Completed', date: { $gte: start, $lte: end } }),
    Appointment.countDocuments({ status: 'No-show', date: { $gte: start, $lte: end } }),
    Appointment.countDocuments({ status: 'Booked', date: { $gte: start, $lte: end } }),
  ]);
  res.json({ totalClients, booked, completedToday, noShowToday, todays });
};

// GET /api/manager/queue  -> today's booked, in order, with position
export const getQueue = async (_req: Request, res: Response) => {
  const { start, end } = dayRange();
  const queue = await Appointment.find({ status: 'Booked', date: { $gte: start, $lte: end } })
    .populate('client', 'fullName phone')
    .sort({ date: 1 });
  res.json(queue.map((a, i) => ({ ...a.toObject(), position: i + 1 })));
};

// GET /api/manager/appointments?status=
export const listAppointments = async (req: Request, res: Response) => {
  const { status } = req.query;
  const filter: QueryFilter<IAppointment> = status
    ? { status: String(status) as IAppointment['status'] }
    : {};
  const appts = await Appointment.find(filter)
    .populate('client', 'fullName phone')
    .sort({ date: -1 })
    .limit(200);
  res.json(appts);
};

// POST /api/manager/walkin  { fullName, phone, serviceId, barber, date? }
export const addWalkIn = async (req: Request, res: Response) => {
  try {
    const { fullName, phone, serviceId, barber, date } = req.body;
    if (!fullName || !phone || !serviceId || !barber) {
      return res.status(400).json({ message: 'Name, phone, service and barber are required' });
    }
    const service = await Service.findById(serviceId);
    if (!service) return res.status(400).json({ message: 'Invalid service' });

    let client = await Client.findOne({ phone, active: true }).sort({ createdAt: -1 });
    if (!client) client = await Client.create({ fullName, phone, preferredService: service.name });

    const resolved = await resolveBarber(barber);
    const appt = await Appointment.create({
      client: client.id,
      serviceName: service.name,
      servicePrice: service.price,
      barber: resolved.barber,
      barberId: resolved.barberId,
      date: date || new Date(),
      status: 'Booked',
      deposit: { amount: DEPOSIT_AMOUNT, status: 'Paid', reference: 'WALK-IN' },
    });
    if (resolved.barberId) {
      notifyBarber(resolved.barberId, 'Walk-in added',
        `${client.fullName} — ${service.name} (added by the front desk)`,
        { kind: 'walk-in', appointmentId: appt.id });
    }
    res.status(201).json(await appt.populate('client', 'fullName phone'));
  } catch (err: any) {
    res.status(400).json({ message: err.message || 'Could not add walk-in' });
  }
};

// PUT /api/manager/appointments/:id/complete
export const markComplete = async (req: Request, res: Response) => {
  const appt = await Appointment.findByIdAndUpdate(
    req.params.id,
    { status: 'Completed' },
    { new: true }
  );
  if (!appt) return res.status(404).json({ message: 'Appointment not found' });
  // End the visit only once the whole party is done.
  await deactivateIfVisitDone(appt.client);
  res.json(appt);
};

// PUT /api/manager/appointments/:id/no-show
export const markNoShow = async (req: Request, res: Response) => {
  const appt = await Appointment.findById(req.params.id);
  if (!appt) return res.status(404).json({ message: 'Appointment not found' });

  appt.status = 'No-show';
  appt.deposit.status = 'Forfeited';
  await appt.save();

  const client = await Client.findById(appt.client);
  if (client) {
    client.noShowCount += 1;
    client.excludedUntil = new Date(new Date(appt.date).getTime() + NO_SHOW_GRACE_DAYS * 86400000);
    await client.save();
    emailNoShow({
      to: client.email || '',
      name: client.fullName,
      service: appt.serviceName,
      barber: appt.barber,
      date: appt.date,
    }).catch(() => {});
  }
  res.json(appt);
};

// PUT /api/manager/appointments/:id/cancel
export const cancelAppointment = async (req: Request, res: Response) => {
  const appt = await Appointment.findByIdAndUpdate(
    req.params.id,
    { status: 'Cancelled' },
    { new: true }
  );
  if (!appt) return res.status(404).json({ message: 'Appointment not found' });
  res.json(appt);
};

// ---- Barbers (admin only) ----

// GET /api/manager/barbers
export const listBarbers = async (_req: Request, res: Response) => {
  const barbers = await Barber.find().sort({ active: -1, name: 1 });
  res.json(barbers.map(publicBarber));
};

// POST /api/manager/barbers   { name, email, phone }
export const addBarber = async (req: Request, res: Response) => {
  try {
    const { name, email, phone } = req.body;
    if (!name || !email || !phone) {
      return res.status(400).json({ message: 'Name, email and phone are required' });
    }
    const exists = await Barber.findOne({ email: String(email).trim().toLowerCase() });
    if (exists) return res.status(409).json({ message: 'A barber with that email already exists' });
    const barber = await Barber.create({ name, email, phone });
    res.status(201).json(publicBarber(barber));
  } catch (err: any) {
    res.status(400).json({ message: err.message || 'Could not add barber' });
  }
};

// PUT /api/manager/barbers/:id   { active }
export const setBarberActive = async (req: Request, res: Response) => {
  const barber = await Barber.findByIdAndUpdate(
    req.params.id,
    { active: !!req.body.active },
    { new: true }
  );
  if (!barber) return res.status(404).json({ message: 'Barber not found' });
  res.json(publicBarber(barber));
};

// ---- Reassignment (admin) ----

// GET /api/manager/reassign  -> booked cuts still flagged for reassignment
export const listReassign = async (_req: Request, res: Response) => {
  const appts = await Appointment.find({ needsReassign: true, status: 'Booked' })
    .populate('client', 'fullName phone')
    .sort({ date: 1 });
  res.json(appts);
};

// PUT /api/manager/appointments/:id/assign   { barber }
export const assignBarber = async (req: Request, res: Response) => {
  const appt = await Appointment.findById(req.params.id);
  if (!appt) return res.status(404).json({ message: 'Appointment not found' });
  const previousBarberId = appt.barberId ? String(appt.barberId) : null;
  const resolved = await resolveBarber(req.body?.barber);

  appt.barber = resolved.barber;
  appt.barberId = resolved.barberId as any;
  appt.needsReassign = false;
  await appt.save();

  const client = await Client.findById(appt.client);
  if (client) {
    notifyClient(String(appt.client), 'Barber updated',
      `You're now booked with ${resolved.barber} for your ${appt.serviceName} at ${fmtTime(appt.date)}.`,
      { kind: 'reassigned', appointmentId: appt.id });
  }
  if (resolved.barberId) {
    notifyBarber(resolved.barberId, 'Booking assigned to you',
      `${client?.fullName || 'A customer'} — ${appt.serviceName} at ${fmtTime(appt.date)}`,
      { kind: 'reassigned-in', appointmentId: appt.id });
  }
  if (previousBarberId && previousBarberId !== resolved.barberId) {
    notifyBarber(previousBarberId, 'Booking moved off your list',
      `${client?.fullName || 'A customer'} was moved to ${resolved.barber}.`,
      { kind: 'reassigned-out', appointmentId: appt.id });
  }
  res.json(await appt.populate('client', 'fullName phone'));
};

// ---- Admin notifications (shared inbox) ----

// GET /api/manager/notifications
export const listNotifications = async (_req: Request, res: Response) => {
  const items = await Notification.find({ audience: 'admin' }).sort({ createdAt: -1 }).limit(50);
  res.json(items);
};

// POST /api/manager/notifications/read   { id? }
export const markNotificationsRead = async (req: Request, res: Response) => {
  const filter: Record<string, unknown> = { audience: 'admin' };
  if (req.body?.id) filter._id = req.body.id;
  await Notification.updateMany(filter, { $set: { read: true } });
  res.json({ ok: true });
};
