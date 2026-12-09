import { Schema, model, Document } from 'mongoose';
import { Appointment } from './Appointment';

export interface IClient extends Document {
  fullName: string;
  phone: string;
  email: string;
  preferredService: string;
  notes: string;
  noShowCount: number;
  /** When set and in the future, the client is excluded from the active queue. */
  excludedUntil: Date | null;
  /**
   * A client session is live for exactly one visit. Once the haircut is marked
   * done (by the customer or a manager) the client is deactivated and can no
   * longer sign in — their next visit creates a fresh client, even with the
   * same name/phone/email. This is the "no passwords to remember" model.
   */
  active: boolean;
  deactivatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const clientSchema = new Schema<IClient>(
  {
    fullName: { type: String, required: [true, 'Full name is required'], trim: true },
    // Not unique: one person books again on a later visit as a brand-new client.
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      index: true,
    },
    email: { type: String, default: '', trim: true, lowercase: true },
    preferredService: { type: String, default: 'Fade', trim: true },
    notes: { type: String, default: '', trim: true },
    noShowCount: { type: Number, default: 0 },
    excludedUntil: { type: Date, default: null },
    active: { type: Boolean, default: true, index: true },
    deactivatedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

/** Last 5 digits of the phone, used for the lightweight customer login. */
export const last5 = (phone: string): string => {
  const digits = (phone || '').replace(/\D/g, '');
  return digits.slice(-5);
};

export const Client = model<IClient>('Client', clientSchema);

/** End a client's one-visit session so they can no longer sign in. */
export const deactivateClient = async (clientId: unknown): Promise<void> => {
  if (!clientId) return;
  await Client.findByIdAndUpdate(clientId, { active: false, deactivatedAt: new Date() });
};

/**
 * End the session only once the whole visit is finished — i.e. the client has
 * no outstanding Pending-Payment or Booked appointments (a party of a dad + his
 * boys all has to be done). Returns true if the client was deactivated.
 */
export const deactivateIfVisitDone = async (clientId: unknown): Promise<boolean> => {
  if (!clientId) return false;
  const remaining = await Appointment.countDocuments({
    client: clientId as any,
    status: { $in: ['Pending-Payment', 'Booked'] },
  });
  if (remaining > 0) return false;
  await Client.findByIdAndUpdate(clientId, { active: false, deactivatedAt: new Date() });
  return true;
};
