import { Schema, model, Document, Types } from 'mongoose';

/** Who the message is for. 'admin' is a shared inbox (any manager-key holder). */
export type NotiAudience = 'client' | 'barber' | 'admin';

export interface INotification extends Document {
  audience: NotiAudience;
  /** The specific client/barber it's for. Null for the shared admin inbox. */
  recipient: Types.ObjectId | null;
  title: string;
  body: string;
  read: boolean;
  /** Free-form extras the UI can act on, e.g. { appointmentId, kind }. */
  meta: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    audience: { type: String, enum: ['client', 'barber', 'admin'], required: true },
    recipient: { type: Schema.Types.ObjectId, default: null },
    title: { type: String, required: true, trim: true },
    body: { type: String, default: '', trim: true },
    read: { type: Boolean, default: false },
    meta: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

notificationSchema.index({ audience: 1, recipient: 1, read: 1, createdAt: -1 });

export const Notification = model<INotification>('Notification', notificationSchema);
