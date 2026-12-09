import { Schema, model, Document, Types } from 'mongoose';

/** A single day a barber has marked themselves off. */
export interface IUnavailability extends Document {
  barber: Types.ObjectId;
  barberName: string;
  /** Midnight (start) of the day off. */
  day: Date;
  reason: string;
  createdAt: Date;
  updatedAt: Date;
}

const unavailabilitySchema = new Schema<IUnavailability>(
  {
    barber: { type: Schema.Types.ObjectId, ref: 'Barber', required: true },
    barberName: { type: String, required: true, trim: true },
    day: { type: Date, required: true },
    reason: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

unavailabilitySchema.index({ barber: 1, day: 1 }, { unique: true });

export const Unavailability = model<IUnavailability>('Unavailability', unavailabilitySchema);

/** Normalise any date to local midnight so a "day off" compares cleanly. */
export const startOfDay = (d: Date | string): Date => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
