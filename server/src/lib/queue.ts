import { Appointment } from '../models/Appointment';

/** Start/end of the calendar day containing `d`. */
export const dayRange = (d = new Date()) => {
  const start = new Date(d);
  start.setHours(0, 0, 0, 0);
  const end = new Date(d);
  end.setHours(23, 59, 59, 999);
  return { start, end };
};

/**
 * Position of an appointment in its day's active queue (1-based), plus the
 * number ahead and a rough wait estimate. Only `Booked` appointments count,
 * ordered by time — no-shows and cancellations are already out of the queue.
 */
export const queueInfo = async (appointmentId: string) => {
  const appt = await Appointment.findById(appointmentId);
  if (!appt || appt.status !== 'Booked') return null;

  const { start, end } = dayRange(appt.date);
  const sameDay = await Appointment.find({
    status: 'Booked',
    date: { $gte: start, $lte: end },
  }).sort({ date: 1 });

  const index = sameDay.findIndex((a) => a.id === appt.id);
  if (index === -1) return null;

  const ahead = index; // people before them
  const AVG_MIN = 30;
  return {
    position: index + 1,
    ahead,
    total: sameDay.length,
    estimatedWaitMin: ahead * AVG_MIN,
  };
};
