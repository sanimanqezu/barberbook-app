import { Router } from 'express';
import {
  createBooking,
  confirmBooking,
  myBookings,
  rescheduleBooking,
  completeOwnBooking,
  addPeople,
  changeBarber,
} from '../controllers/bookingController';
import { requireClient } from '../middleware/auth';

const router = Router();

router.use(requireClient); // all booking routes require a signed-in customer

router.post('/', createBooking);
router.post('/add-people', addPeople);
router.get('/mine', myBookings);
router.post('/:id/confirm', confirmBooking);
router.post('/:id/reschedule', rescheduleBooking);
router.post('/:id/complete', completeOwnBooking);
router.post('/:id/change-barber', changeBarber);

export default router;
