import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { connectDB } from './config/db';
import { Service, DEFAULT_SERVICES } from './models/Service';
import { Client } from './models/Client';
import { Barber } from './models/Barber';
import { Appointment, DEPOSIT_AMOUNT } from './models/Appointment';
import { startReminderWorker } from './worker/reminders';
import { startKeepAlive } from './lib/keepalive';
import { isStub } from './integrations/integrationClient';

import authRoutes from './routes/authRoutes';
import serviceRoutes from './routes/serviceRoutes';
import bookingRoutes from './routes/bookingRoutes';
import managerRoutes from './routes/managerRoutes';
import clientRoutes from './routes/clientRoutes';
import barberRoutes from './routes/barberRoutes';
import barbersPublicRoutes from './routes/barbersPublicRoutes';
import notificationRoutes from './routes/notificationRoutes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/barberbook';

// Security headers.
app.use(helmet());

// Lock CORS to the configured frontend origin(s) instead of a wildcard.
// Set CORS_ORIGIN to the real frontend URL (comma-separate multiple origins).
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
app.use(cors({ origin: allowedOrigins, credentials: true }));

app.use(express.json());

app.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'BarberBook API',
    integrations: isStub() ? 'stub (email/payment simulated)' : 'portfolio-api bridge',
  });
});

// Lightweight liveness ping for the keep-alive mesh (does no DB work).
app.get('/api/ping', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/manager', managerRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/barber', barberRoutes);
app.use('/api/barbers', barbersPublicRoutes);
app.use('/api/notifications', notificationRoutes);

app.use((_req, res) => res.status(404).json({ message: 'Route not found' }));

/** Seed the SA service menu once, if the collection is empty. */
const seedServices = async () => {
  const count = await Service.countDocuments();
  if (count === 0) {
    await Service.insertMany(DEFAULT_SERVICES);
    console.log(`💈 Seeded ${DEFAULT_SERVICES.length} default services`);
  }
};

/** Seed two barbers if none exist, so a fresh DB has staff to log in with.
 *  Dev login = email + last 5 digits of phone (Musa -> 00001, Katlego -> 00002). */
const seedBarbers = async () => {
  const count = await Barber.countDocuments();
  if (count === 0) {
    await Barber.insertMany([
      { name: 'Musa', email: 'musa@barberbook.local', phone: '082 000 0001' },
      { name: 'Katlego', email: 'katlego@barberbook.local', phone: '082 000 0002' },
    ]);
    console.log('💈 Seeded 2 barbers (login: musa@barberbook.local / 00001)');
  }
};

/** Seed a few demo clients + today's appointments on a brand-new (empty) DB,
 *  so a fresh deployment shows a live queue instead of empty dashboards.
 *  Only runs when there are no clients yet, so real usage is never touched. */
const seedSampleData = async () => {
  if ((await Client.countDocuments()) > 0) return;
  const [musa, katlego] = await Promise.all([
    Barber.findOne({ name: 'Musa' }),
    Barber.findOne({ name: 'Katlego' }),
  ]);
  if (!musa || !katlego) return;

  const clients = await Client.insertMany([
    { fullName: 'Thabo Mokoena', phone: '082 123 4567', email: 'thabo@example.com', preferredService: 'Fade' },
    { fullName: 'Sipho Khumalo', phone: '084 345 6789', email: 'sipho@example.com', preferredService: 'Fade + Beard' },
    { fullName: 'Lwazi Zulu', phone: '071 456 7890', email: 'lwazi@example.com', preferredService: 'Beard Trim' },
  ]);

  const now = Date.now();
  const paidDeposit = { amount: DEPOSIT_AMOUNT, status: 'Paid' as const, reference: 'SEED' };
  await Appointment.insertMany([
    { client: clients[0]._id, serviceName: 'Fade', servicePrice: 90, barber: 'Musa', barberId: musa._id,
      date: new Date(now + 60 * 60000), status: 'Booked', deposit: paidDeposit },
    { client: clients[1]._id, serviceName: 'Fade + Beard', servicePrice: 140, barber: 'Katlego', barberId: katlego._id,
      date: new Date(now + 90 * 60000), status: 'Booked', deposit: paidDeposit },
    { client: clients[2]._id, serviceName: 'Beard Trim', servicePrice: 50, barber: 'Musa', barberId: musa._id,
      date: new Date(now - 26 * 60 * 60000), status: 'Completed', deposit: paidDeposit },
  ]);
  console.log('💈 Seeded demo clients + appointments (fresh DB)');
};

/**
 * Earlier versions made `phone` unique. We now allow the same phone to book
 * again on a new visit, so drop that legacy index if it's still around.
 */
const dropLegacyPhoneIndex = async () => {
  try {
    await Client.collection.dropIndex('phone_1');
    console.log('🔧 Dropped legacy unique index on Client.phone');
  } catch {
    /* index not present — fine */
  }
};

connectDB(MONGODB_URI).then(async () => {
  await seedServices();
  await seedBarbers();
  await seedSampleData();
  await dropLegacyPhoneIndex();
  startReminderWorker();
  startKeepAlive();
  app.listen(PORT, () => console.log(`🚀 BarberBook API running on port ${PORT}`));
});
