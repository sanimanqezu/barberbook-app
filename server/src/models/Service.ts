import { Schema, model, Document } from 'mongoose';

export interface IService extends Document {
  name: string;
  price: number;
  durationMin: number;
  category: 'Cut' | 'Beard' | 'Combo' | 'Styling' | 'Add-on';
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const serviceSchema = new Schema<IService>(
  {
    name: { type: String, required: true, trim: true, unique: true },
    price: { type: Number, required: true, min: 0 },
    durationMin: { type: Number, required: true, min: 5, default: 30 },
    category: {
      type: String,
      enum: ['Cut', 'Beard', 'Combo', 'Styling', 'Add-on'],
      default: 'Cut',
    },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Service = model<IService>('Service', serviceSchema);

/** South African barber menu — seeded defaults (manager-editable). */
export const DEFAULT_SERVICES: Array<Pick<IService, 'name' | 'price' | 'durationMin' | 'category'>> = [
  { name: 'Chiskop (clean shave)', price: 60, durationMin: 20, category: 'Cut' },
  { name: 'Fade', price: 90, durationMin: 30, category: 'Cut' },
  { name: 'Low Fade', price: 100, durationMin: 35, category: 'Cut' },
  { name: 'High Fade', price: 100, durationMin: 35, category: 'Cut' },
  { name: 'Skin / Bald Fade', price: 120, durationMin: 40, category: 'Cut' },
  { name: 'Taper Fade', price: 100, durationMin: 35, category: 'Cut' },
  { name: 'Buzz Cut', price: 70, durationMin: 20, category: 'Cut' },
  { name: 'Afro Shape-up', price: 90, durationMin: 30, category: 'Cut' },
  { name: 'Kids Cut', price: 60, durationMin: 25, category: 'Cut' },
  { name: 'Line-up / Edge-up', price: 40, durationMin: 15, category: 'Beard' },
  { name: 'Beard Trim', price: 50, durationMin: 20, category: 'Beard' },
  { name: 'Beard Trim + Line-up', price: 80, durationMin: 30, category: 'Beard' },
  { name: 'Fade + Beard', price: 140, durationMin: 50, category: 'Combo' },
  { name: 'Fade + Shave', price: 150, durationMin: 50, category: 'Combo' },
  { name: 'Sponge Twists', price: 120, durationMin: 45, category: 'Styling' },
  { name: 'Dreadlock Retwist', price: 150, durationMin: 60, category: 'Styling' },
  { name: 'Hair Pattern / Design', price: 50, durationMin: 15, category: 'Add-on' },
  { name: 'Colour / Dye', price: 80, durationMin: 30, category: 'Add-on' },
];
