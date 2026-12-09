import axios from 'axios';
import type {
  Service, Account, Booking, PaymentStart, PartyMember, ManagerStats, QueueRow,
  Barber, BarberOption, Noti, BarberClient, DayOff,
} from './types';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '' });

// ---- token handling ----
const TOKEN_KEY = 'bb_token';
const MGR_KEY = 'bb_mgr';
const STAFF_KEY = 'bb_staff';

export const getToken = () => localStorage.getItem(TOKEN_KEY) || '';
export const setToken = (t: string) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);
export const getMgrKey = () => localStorage.getItem(MGR_KEY) || '';
export const setMgrKey = (k: string) => localStorage.setItem(MGR_KEY, k);
export const clearMgrKey = () => localStorage.removeItem(MGR_KEY);
export const getStaffToken = () => localStorage.getItem(STAFF_KEY) || '';
export const setStaffToken = (t: string) => localStorage.setItem(STAFF_KEY, t);
export const clearStaffToken = () => localStorage.removeItem(STAFF_KEY);

api.interceptors.request.use((cfg) => {
  const t = getToken();
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  const mk = getMgrKey();
  if (mk) cfg.headers['X-Manager-Key'] = mk;
  const st = getStaffToken();
  if (st) cfg.headers['X-Staff-Token'] = st;
  return cfg;
});

const data = <T>(p: Promise<{ data: T }>) => p.then((r) => r.data);

// ---- public ----
export const listServices = () => data<Service[]>(api.get('/api/services'));
export const listBarbers = (date?: string) =>
  data<BarberOption[]>(api.get('/api/barbers', { params: date ? { date } : {} }));

// ---- customer auth ----
export const register = (body: { fullName: string; phone: string; email?: string; preferredService?: string }) =>
  data<{ token: string; client: Account }>(api.post('/api/auth/register', body));
export const login = (body: { identifier: string; pin: string }) =>
  data<{ token: string; client: Account }>(api.post('/api/auth/login', body));
export const me = () => data<Account>(api.get('/api/auth/me'));

// ---- bookings ----
export const createBooking = (body: { people: PartyMember[]; barber: string; date: string }) =>
  data<PaymentStart>(api.post('/api/bookings', body));
export const addPeople = (body: { people: PartyMember[] }) =>
  data<PaymentStart>(api.post('/api/bookings/add-people', body));
export const confirmBooking = (id: string, stubPaid = true) =>
  data<{ status: string; paid: boolean; queue: Booking['queue'] }>(
    api.post(`/api/bookings/${id}/confirm`, { stubPaid })
  );
export const myBookings = () => data<Booking[]>(api.get('/api/bookings/mine'));
export const rescheduleBooking = (id: string, date: string) =>
  data<PaymentStart & { rescheduled?: boolean }>(api.post(`/api/bookings/${id}/reschedule`, { date }));
export const completeOwnBooking = (id: string) =>
  data<{ status: string; signedOut: boolean }>(api.post(`/api/bookings/${id}/complete`));
export const changeBarber = (id: string, barber: string) =>
  data<{ status: string; barber: string; queue: Booking['queue'] }>(
    api.post(`/api/bookings/${id}/change-barber`, { barber })
  );

// ---- customer notifications ----
export const myNotifications = () => data<Noti[]>(api.get('/api/notifications'));
export const markNotiRead = (id?: string) =>
  data(api.post('/api/notifications/read', id ? { id } : {}));

// ---- manager ----
export const managerStats = () => data<ManagerStats>(api.get('/api/manager/stats'));
export const managerQueue = () => data<QueueRow[]>(api.get('/api/manager/queue'));
export const managerAppointments = (status = '') =>
  data<QueueRow[]>(api.get('/api/manager/appointments', { params: status ? { status } : {} }));
export const addWalkIn = (body: { fullName: string; phone: string; serviceId: string; barber: string }) =>
  data<QueueRow>(api.post('/api/manager/walkin', body));
export const markComplete = (id: string) => data(api.put(`/api/manager/appointments/${id}/complete`));
export const markNoShow = (id: string) => data(api.put(`/api/manager/appointments/${id}/no-show`));
export const cancelAppt = (id: string) => data(api.put(`/api/manager/appointments/${id}/cancel`));

// manager service management
export const allServices = () => data<Service[]>(api.get('/api/services', { params: { all: 1 } }));
export const createService = (body: Partial<Service>) => data<Service>(api.post('/api/services', body));
export const updateService = (id: string, body: Partial<Service>) =>
  data<Service>(api.put(`/api/services/${id}`, body));
export const deleteService = (id: string) => data(api.delete(`/api/services/${id}`));

// verify the manager key works (any protected GET)
export const checkManager = () => api.get('/api/manager/stats').then(() => true);

// ---- admin: barbers, reassignment, notifications ----
export const mgrBarbers = () => data<Barber[]>(api.get('/api/manager/barbers'));
export const mgrAddBarber = (body: { name: string; email: string; phone: string }) =>
  data<Barber>(api.post('/api/manager/barbers', body));
export const mgrSetBarberActive = (id: string, active: boolean) =>
  data<Barber>(api.put(`/api/manager/barbers/${id}`, { active }));
export const mgrReassignList = () => data<QueueRow[]>(api.get('/api/manager/reassign'));
export const mgrAssign = (id: string, barber: string) =>
  data(api.put(`/api/manager/appointments/${id}/assign`, { barber }));
export const mgrNotifications = () => data<Noti[]>(api.get('/api/manager/notifications'));
export const mgrMarkRead = (id?: string) =>
  data(api.post('/api/manager/notifications/read', id ? { id } : {}));

// ---- barber portal ----
export const barberLogin = (body: { identifier: string; pin: string }) =>
  data<{ token: string; barber: Barber }>(api.post('/api/barber/login', body));
export const barberMe = () => data<Barber>(api.get('/api/barber/me'));
export const barberQueue = () => data<QueueRow[]>(api.get('/api/barber/queue'));
export const barberAppointments = () => data<QueueRow[]>(api.get('/api/barber/appointments'));
export const barberClients = () => data<BarberClient[]>(api.get('/api/barber/clients'));
export const barberNotifications = () => data<Noti[]>(api.get('/api/barber/notifications'));
export const barberMarkRead = (id?: string) =>
  data(api.post('/api/barber/notifications/read', id ? { id } : {}));
export const barberDayOffs = () => data<DayOff[]>(api.get('/api/barber/day-offs'));
export const barberDayOff = (body: { date: string; reason?: string }) =>
  data<{ ok: boolean; affected: number }>(api.post('/api/barber/day-off', body));
export const barberComplete = (id: string) => data(api.put(`/api/barber/appointments/${id}/complete`));
export const barberNoShow = (id: string) => data(api.put(`/api/barber/appointments/${id}/no-show`));
