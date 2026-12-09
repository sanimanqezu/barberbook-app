import { Router } from 'express';
import {
  getStats,
  getQueue,
  listAppointments,
  addWalkIn,
  markComplete,
  markNoShow,
  cancelAppointment,
  listBarbers,
  addBarber,
  setBarberActive,
  listReassign,
  assignBarber,
  listNotifications,
  markNotificationsRead,
} from '../controllers/managerController';
import { requireManager } from '../middleware/auth';

const router = Router();

router.use(requireManager); // all manager routes require the manager key

router.get('/stats', getStats);
router.get('/queue', getQueue);
router.get('/appointments', listAppointments);
router.post('/walkin', addWalkIn);
router.put('/appointments/:id/complete', markComplete);
router.put('/appointments/:id/no-show', markNoShow);
router.put('/appointments/:id/cancel', cancelAppointment);
router.put('/appointments/:id/assign', assignBarber);

// barbers (admin manages the roster)
router.get('/barbers', listBarbers);
router.post('/barbers', addBarber);
router.put('/barbers/:id', setBarberActive);

// reassignment queue + admin notifications
router.get('/reassign', listReassign);
router.get('/notifications', listNotifications);
router.post('/notifications/read', markNotificationsRead);

export default router;
