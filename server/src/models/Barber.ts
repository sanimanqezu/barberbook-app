import { Schema, model, Document } from 'mongoose';

/**
 * A real barber (employee). Barbers are created by the admin in the manager
 * portal and log in with their email + the last 5 digits of their phone (the
 * same lightweight "PIN" scheme the customers use while we're in development).
 */
export interface IBarber extends Document {
  name: string;
  email: string;
  phone: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const barberSchema = new Schema<IBarber>(
  {
    name: { type: String, required: [true, 'Barber name is required'], trim: true },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      unique: true,
    },
    phone: { type: String, required: [true, 'Phone is required'], trim: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Barber = model<IBarber>('Barber', barberSchema);

export const publicBarber = (b: any) => ({
  id: b.id,
  name: b.name,
  email: b.email,
  phone: b.phone,
  active: b.active,
});
