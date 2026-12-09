import { Router } from 'express';
import { listPublicBarbers } from '../controllers/barberController';

const router = Router();

// GET /api/barbers?date=ISO  -> active barbers (optionally free on that day)
router.get('/', listPublicBarbers);

export default router;
