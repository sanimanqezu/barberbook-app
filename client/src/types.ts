export interface Service {
  _id: string;
  name: string;
  price: number;
  durationMin: number;
  category: 'Cut' | 'Beard' | 'Combo' | 'Styling' | 'Add-on';
  active: boolean;
}

export interface Account {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  preferredService: string;
}

export interface QueueInfo {
  position: number;
  ahead: number;
  total: number;
  estimatedWaitMin: number;
}

export type BookingStatus =
  | 'Pending-Payment' | 'Booked' | 'Completed' | 'No-show' | 'Cancelled' | 'Rescheduled';

export interface Booking {
  id: string;
  forName: string;
  serviceName: string;
  servicePrice: number;
  barber: string;
  barberId: string | null;
  needsReassign: boolean;
  date: string;
  status: BookingStatus;
  deposit: { amount: number; status: string; reference: string };
  canReschedule: boolean;
  rescheduleUntil: string | null;
  queue: QueueInfo | null;
}

export interface Barber {
  id: string;
  name: string;
  email: string;
  phone: string;
  active: boolean;
}

export interface BarberOption {
  id: string;
  name: string;
}

export interface Noti {
  _id: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
  meta?: Record<string, unknown>;
}

export interface BarberClient {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  visits: number;
  lastSeen: string;
}

export interface DayOff {
  _id: string;
  day: string;
  reason: string;
}

export interface PaymentStart {
  appointmentId: string;
  appointmentIds?: string[];
  count?: number;
  perPerson?: number;
  deposit: number;
  authorizationUrl: string | null;
  reference: string;
  stub: boolean;
  needsPayment?: boolean;
}

export interface PartyMember {
  serviceId: string;
  forName: string;
}

export interface ManagerStats {
  totalClients: number;
  booked: number;
  completedToday: number;
  noShowToday: number;
  todays: number;
}

export interface QueueRow {
  _id: string;
  position: number;
  forName?: string;
  serviceName: string;
  barber: string;
  barberId?: string | null;
  needsReassign?: boolean;
  date: string;
  status: BookingStatus;
  client: { _id: string; fullName: string; phone: string } | null;
  deposit: { amount: number; status: string };
}
