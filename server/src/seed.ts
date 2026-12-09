import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from './config/db';
import { Client } from './models/Client';
import { Appointment, DEPOSIT_AMOUNT } from './models/Appointment';
import { Service, DEFAULT_SERVICES } from './models/Service';
import { Barber } from './models/Barber';
import { Notification } from './models/Notification';
import { Unavailability } from './models/Unavailability';

dotenv.config();

const run = async () => {
  await connectDB(process.env.MONGODB_URI || 'mongodb://localhost:27017/barberbook');

  await Promise.all([
    Client.deleteMany({}), Appointment.deleteMany({}), Service.deleteMany({}),
    Barber.deleteMany({}), Notification.deleteMany({}), Unavailability.deleteMany({}),
  ]);

  await Service.insertMany(DEFAULT_SERVICES);

  // Barbers log in with email + last 5 digits of phone (dev scheme).
  const barbers = await Barber.insertMany([
    { name: 'Musa', email: 'musa@barberbook.local', phone: '082 000 0001' },     // PIN 00001
    { name: 'Katlego', email: 'katlego@barberbook.local', phone: '082 000 0002' }, // PIN 00002
  ]);
  const musa = barbers[0];
  const katlego = barbers[1];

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

  console.log(`🌱 Seeded ${DEFAULT_SERVICES.length} services, ${barbers.length} barbers, ${clients.length} clients, 3 appointments`);
  await mongoose.disconnect();
  process.exit(0);
};

run();
