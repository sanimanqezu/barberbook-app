import { Router } from 'express';
import {
  login, me, myQueue, myAppointments, myClients,
  listNotifications, markRead, dayOff, myDayOffs, completeOwn, noShowOwn,
} from '../controllers/barberController';
import { requireBarber } from '../middleware/auth';

const router = Router();

// public: barber sign-in
router.post('/login', login);

// everything below needs a staff token
router.use(requireBarber);
router.get('/me', me);
router.get('/queue', myQueue);
router.get('/appointments', myAppointments);
router.get('/clients', myClients);
router.get('/notifications', listNotifications);
router.post('/notifications/read', markRead);
router.get('/day-offs', myDayOffs);
router.post('/day-off', dayOff);
router.put('/appointments/:id/complete', completeOwn);
router.put('/appointments/:id/no-show', noShowOwn);

export default router;
