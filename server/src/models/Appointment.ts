import { Schema, model, Document, Types } from 'mongoose';

export type AppointmentStatus =
  | 'Pending-Payment'
  | 'Booked'
  | 'Completed'
  | 'No-show'
  | 'Cancelled'
  | 'Rescheduled';

export type DepositStatus = 'Unpaid' | 'Paid' | 'Forfeited' | 'Refunded';

export interface IAppointment extends Document {
  client: Types.ObjectId;
  /** Who this specific cut is for. Empty = the account holder; otherwise a guest
   *  in their party (e.g. a dad booking his sons under his own account). */
  forName: string;
  serviceName: string;
  servicePrice: number;
  /** Display name of the barber (or "Any barber"). */
  barber: string;
  /** Link to the real Barber record. Null = unassigned / "Any barber". */
  barberId: Types.ObjectId | null;
  /** Set when the assigned barber marked that day off — the customer (or the
   *  manager) needs to pick a replacement. */
  needsReassign: boolean;
  date: Date;
  status: AppointmentStatus;
  deposit: {
    amount: number;
    status: DepositStatus;
    reference: string;
  };
  reminders: {
    sent60: boolean;
    sent30: boolean;
    sent15: boolean;
  };
  /** If this booking replaced an earlier one (reschedule), the original id. */
  rescheduleOf: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const appointmentSchema = new Schema<IAppointment>(
  {
    client: { type: Schema.Types.ObjectId, ref: 'Client', required: true },
    forName: { type: String, default: '', trim: true },
    serviceName: { type: String, required: true, trim: true },
    servicePrice: { type: Number, required: true, min: 0 },
    barber: { type: String, required: [true, 'Barber name is required'], trim: true },
    barberId: { type: Schema.Types.ObjectId, ref: 'Barber', default: null },
    needsReassign: { type: Boolean, default: false },
    date: { type: Date, required: [true, 'Appointment date is required'] },
    status: {
      type: String,
      enum: ['Pending-Payment', 'Booked', 'Completed', 'No-show', 'Cancelled', 'Rescheduled'],
      default: 'Pending-Payment',
    },
    deposit: {
      amount: { type: Number, default: 30 },
      status: {
        type: String,
        enum: ['Unpaid', 'Paid', 'Forfeited', 'Refunded'],
        default: 'Unpaid',
      },
      reference: { type: String, default: '' },
    },
    reminders: {
      sent60: { type: Boolean, default: false },
      sent30: { type: Boolean, default: false },
      sent15: { type: Boolean, default: false },
    },
    rescheduleOf: { type: Schema.Types.ObjectId, ref: 'Appointment', default: null },
  },
  { timestamps: true }
);

// Fast lookups for the reminder worker and the queue.
appointmentSchema.index({ status: 1, date: 1 });

export const Appointment = model<IAppointment>('Appointment', appointmentSchema);

/** Flat deposit every booking must pay (ZAR). */
export const DEPOSIT_AMOUNT = 30;
/** After a no-show, the client may still reschedule for this many days. */
export const NO_SHOW_GRACE_DAYS = 3;
