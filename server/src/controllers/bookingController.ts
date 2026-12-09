import { Response } from 'express';
import { AuthedRequest } from '../middleware/auth';
import { Appointment, DEPOSIT_AMOUNT, NO_SHOW_GRACE_DAYS } from '../models/Appointment';
import { Client, deactivateIfVisitDone } from '../models/Client';
import { Service } from '../models/Service';
import { Barber } from '../models/Barber';
import { initializePayment, verifyPayment } from '../integrations/integrationClient';
import { queueInfo } from '../lib/queue';
import { emailBookingConfirmed } from '../lib/emails';
import { notifyBarber } from '../lib/notify';

const APP_URL = process.env.APP_BASE_URL || 'http://localhost:5173';

/** Resolve a barber name to a real Barber record. "Any barber"/blank/unknown
 *  stays unassigned (barberId null) so the admin can place it later. */
export const resolveBarber = async (
  name: string
): Promise<{ barber: string; barberId: string | null }> => {
  const clean = String(name || '').trim();
  if (!clean || /^any\b/i.test(clean)) return { barber: 'Any barber', barberId: null };
  const found = await Barber.findOne({ name: clean, active: true });
  return found ? { barber: found.name, barberId: found.id } : { barber: clean, barberId: null };
};

const fmtTime = (d: Date | string) =>
  new Date(d).toLocaleString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const graceEnd = (missed: Date) =>
  new Date(new Date(missed).getTime() + NO_SHOW_GRACE_DAYS * 86400000);

/** Can this appointment still be rescheduled by the customer right now? */
const canReschedule = (a: any): boolean => {
  const now = Date.now();
  if (a.status === 'Booked') return new Date(a.date).getTime() > now;
  if (a.status === 'No-show') return now <= graceEnd(a.date).getTime();
  return false;
};

const resetReminders = () => ({ sent60: false, sent30: false, sent15: false });

/** Normalise a booking request into a list of { serviceId, forName }. Supports
 *  both the single-service shape and a `people` array (dad + his boys). */
const readPeople = (body: any): Array<{ serviceId: string; forName: string }> => {
  const list = Array.isArray(body.people) && body.people.length
    ? body.people
    : [{ serviceId: body.serviceId, forName: body.forName }];
  return list
    .filter((p: any) => p && p.serviceId)
    .map((p: any) => ({ serviceId: String(p.serviceId), forName: String(p.forName || '').trim() }));
};

/** Create one Pending-Payment appointment per person, tied by a shared payment
 *  reference, then open a single deposit payment for the whole party. */
const openParty = async (opts: {
  client: any;
  people: Array<{ serviceId: string; forName: string }>;
  barber: string;
  date: string | Date;
}) => {
  const resolved = [];
  for (const p of opts.people) {
    const service = await Service.findById(p.serviceId);
    if (!service || !service.active) throw new Error('One of the chosen services is unavailable');
    resolved.push({ service, forName: p.forName });
  }

  const { barber, barberId } = await resolveBarber(opts.barber);

  const created = await Appointment.insertMany(
    resolved.map((r) => ({
      client: opts.client.id,
      forName: r.forName,
      serviceName: r.service.name,
      servicePrice: r.service.price,
      barber,
      barberId,
      date: opts.date,
      status: 'Pending-Payment',
      deposit: { amount: DEPOSIT_AMOUNT, status: 'Unpaid', reference: '' },
    }))
  );

  const total = DEPOSIT_AMOUNT * created.length;
  const pay = await initializePayment({
    email: opts.client.email || `${opts.client.phone}@barberbook.local`,
    amount: total,
    callbackUrl: `${APP_URL}/booking/${created[0].id}`,
    metadata: { appointmentIds: created.map((a) => a.id).join(','), clientId: opts.client.id },
  });
  await Appointment.updateMany(
    { _id: { $in: created.map((a) => a._id) } },
    { $set: { 'deposit.reference': pay.reference } }
  );

  return {
    appointmentId: created[0].id, // primary — use to confirm the whole group
    appointmentIds: created.map((a) => a.id),
    count: created.length,
    perPerson: DEPOSIT_AMOUNT,
    deposit: total,
    authorizationUrl: pay.authorizationUrl,
    reference: pay.reference,
    stub: pay.stub,
  };
};

// POST /api/bookings   { serviceId | people:[{serviceId,forName}], barber, date }
export const createBooking = async (req: AuthedRequest, res: Response) => {
  try {
    const { barber, date } = req.body;
    const client = await Client.findById(req.clientId);
    if (!client) return res.status(404).json({ message: 'Client not found' });
    const people = readPeople(req.body);
    if (!people.length) return res.status(400).json({ message: 'Choose at least one service' });
    if (!barber || !date) return res.status(400).json({ message: 'Barber and date are required' });
    if (new Date(date).getTime() <= Date.now()) {
      return res.status(400).json({ message: 'Pick a future time' });
    }
    const result = await openParty({ client, people, barber, date });
    res.status(201).json(result);
  } catch (err: any) {
    res.status(400).json({ message: err.message || 'Could not start booking' });
  }
};

// POST /api/bookings/add-people   { people:[{serviceId,forName}], barber?, date? }
// Lets the account holder add guests (e.g. his boys) while already in the queue.
export const addPeople = async (req: AuthedRequest, res: Response) => {
  try {
    const client = await Client.findById(req.clientId);
    if (!client) return res.status(404).json({ message: 'Client not found' });
    const people = readPeople(req.body);
    if (!people.length) return res.status(400).json({ message: 'Add at least one person' });

    // Default barber/time to the client's current live booking if not supplied.
    let { barber, date } = req.body;
    if (!barber || !date) {
      const current = await Appointment.findOne({
        client: client.id,
        status: { $in: ['Booked', 'Pending-Payment'] },
      }).sort({ date: 1 });
      barber = barber || current?.barber || 'Any barber';
      date = date || current?.date || new Date(Date.now() + 20 * 60000);
    }
    const result = await openParty({ client, people, barber, date });
    res.status(201).json(result);
  } catch (err: any) {
    res.status(400).json({ message: err.message || 'Could not add people' });
  }
};

// POST /api/bookings/:id/confirm   { stubPaid? }
// Verifies the party's single deposit payment, then books everyone on it.
export const confirmBooking = async (req: AuthedRequest, res: Response) => {
  try {
    const appt = await Appointment.findOne({ _id: req.params.id, client: req.clientId });
    if (!appt) return res.status(404).json({ message: 'Booking not found' });

    const ref = appt.deposit.reference;
    const group = await Appointment.find({ client: req.clientId, 'deposit.reference': ref });
    const pending = group.filter((a) => a.status === 'Pending-Payment');

    if (!pending.length) {
      // Already confirmed (or nothing to pay) — just report the queue.
      return res.json({ status: appt.status, count: group.length, queue: await queueInfo(appt.id) });
    }

    const stubPaid = req.body?.stubPaid !== false; // default true in stub mode
    const result = await verifyPayment(ref, stubPaid);
    if (!result.paid) {
      return res.status(402).json({ message: 'Payment not completed', paid: false });
    }

    await Promise.all(
      pending.map((a) => {
        a.status = 'Booked';
        a.deposit.status = 'Paid';
        a.reminders = resetReminders() as any;
        return a.save();
      })
    );

    // Returning from a no-show: clear the exclusion, send one confirmation.
    const client = await Client.findById(req.clientId);
    if (client) {
      client.excludedUntil = null;
      await client.save();
      const names = pending.map((a) => a.forName).filter(Boolean);
      emailBookingConfirmed({
        to: client.email || '',
        name: client.fullName,
        service: pending.length > 1
          ? `${pending.length} cuts${names.length ? ` (${names.join(', ')})` : ''}`
          : pending[0].serviceName,
        barber: appt.barber,
        date: appt.date,
      }).catch(() => {});

      // Tell each assigned barber a new cut just landed on their list.
      if (client && appt.barberId) {
        const who = client.fullName;
        notifyBarber(
          String(appt.barberId),
          'New booking',
          `${who} — ${pending.length > 1 ? `${pending.length} cuts` : pending[0].serviceName} at ${fmtTime(appt.date)}`,
          { kind: 'new-booking', appointmentId: appt.id }
        );
      }
    }

    res.json({ status: 'Booked', paid: true, count: pending.length, queue: await queueInfo(appt.id) });
  } catch (err: any) {
    res.status(400).json({ message: err.message || 'Could not confirm booking' });
  }
};

// GET /api/bookings/mine
export const myBookings = async (req: AuthedRequest, res: Response) => {
  const appts = await Appointment.find({ client: req.clientId }).sort({ date: -1 });
  const withExtras = await Promise.all(
    appts.map(async (a) => ({
      id: a.id,
      forName: a.forName,
      serviceName: a.serviceName,
      servicePrice: a.servicePrice,
      barber: a.barber,
      barberId: a.barberId ? String(a.barberId) : null,
      needsReassign: a.needsReassign,
      date: a.date,
      status: a.status,
      deposit: a.deposit,
      canReschedule: canReschedule(a),
      rescheduleUntil: a.status === 'No-show' ? graceEnd(a.date) : null,
      queue: a.status === 'Booked' ? await queueInfo(a.id) : null,
    }))
  );
  res.json(withExtras);
};

// POST /api/bookings/:id/complete   -> customer marks their own haircut done
export const completeOwnBooking = async (req: AuthedRequest, res: Response) => {
  try {
    const appt = await Appointment.findOne({ _id: req.params.id, client: req.clientId });
    if (!appt) return res.status(404).json({ message: 'Booking not found' });
    if (appt.status !== 'Booked') {
      return res.status(400).json({ message: `Cannot complete a ${appt.status} booking` });
    }
    appt.status = 'Completed';
    await appt.save();
    // End the visit only once everyone in the party is done.
    const signedOut = await deactivateIfVisitDone(req.clientId);
    res.json({ status: 'Completed', signedOut });
  } catch (err: any) {
    res.status(400).json({ message: err.message || 'Could not complete booking' });
  }
};

// POST /api/bookings/:id/change-barber   { barber }
// The customer picks a different (available) barber — used when their barber
// marks the day off, but allowed on any live booking.
export const changeBarber = async (req: AuthedRequest, res: Response) => {
  try {
    const appt = await Appointment.findOne({ _id: req.params.id, client: req.clientId });
    if (!appt) return res.status(404).json({ message: 'Booking not found' });
    if (appt.status !== 'Booked') {
      return res.status(400).json({ message: `Cannot change the barber on a ${appt.status} booking` });
    }
    const { barber, barberId } = await resolveBarber(req.body?.barber);
    const previousBarberId = appt.barberId ? String(appt.barberId) : null;

    appt.barber = barber;
    appt.barberId = barberId as any;
    appt.needsReassign = false;
    await appt.save();

    const client = await Client.findById(req.clientId);
    if (barberId) {
      notifyBarber(barberId, 'Booking assigned to you',
        `${client?.fullName || 'A customer'} — ${appt.serviceName} at ${fmtTime(appt.date)}`,
        { kind: 'reassigned-in', appointmentId: appt.id });
    }
    if (previousBarberId && previousBarberId !== barberId) {
      notifyBarber(previousBarberId, 'Booking moved off your list',
        `${client?.fullName || 'A customer'} switched to ${barber}.`,
        { kind: 'reassigned-out', appointmentId: appt.id });
    }
    res.json({ status: 'Booked', barber, queue: await queueInfo(appt.id) });
  } catch (err: any) {
    res.status(400).json({ message: err.message || 'Could not change barber' });
  }
};

// POST /api/bookings/:id/reschedule   { date }
export const rescheduleBooking = async (req: AuthedRequest, res: Response) => {
  try {
    const { date } = req.body;
    const appt = await Appointment.findOne({ _id: req.params.id, client: req.clientId });
    if (!appt) return res.status(404).json({ message: 'Booking not found' });
    if (!date || new Date(date).getTime() <= Date.now()) {
      return res.status(400).json({ message: 'Pick a future time' });
    }
    if (!canReschedule(appt)) {
      return res.status(400).json({ message: 'This booking can no longer be rescheduled' });
    }

    if (appt.status === 'Booked') {
      // Deposit already paid — just move it.
      appt.date = new Date(date);
      appt.reminders = resetReminders() as any;
      await appt.save();
      return res.json({ status: 'Booked', rescheduled: true, queue: await queueInfo(appt.id) });
    }

    // No-show within grace window: a fresh deposit is required.
    const client = await Client.findById(appt.client);
    appt.date = new Date(date);
    appt.status = 'Pending-Payment';
    appt.deposit = { amount: DEPOSIT_AMOUNT, status: 'Unpaid', reference: '' } as any;
    appt.reminders = resetReminders() as any;
    const pay = await initializePayment({
      email: client?.email || 'guest@barberbook.local',
      amount: DEPOSIT_AMOUNT,
      callbackUrl: `${APP_URL}/booking/${appt.id}`,
      metadata: { appointmentId: appt.id },
    });
    appt.deposit.reference = pay.reference;
    await appt.save();

    res.json({
      status: 'Pending-Payment',
      needsPayment: true,
      appointmentId: appt.id,
      deposit: DEPOSIT_AMOUNT,
      authorizationUrl: pay.authorizationUrl,
      reference: pay.reference,
      stub: pay.stub,
    });
  } catch (err: any) {
    res.status(400).json({ message: err.message || 'Could not reschedule' });
  }
};
