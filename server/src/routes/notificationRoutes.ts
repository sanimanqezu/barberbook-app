import { Router } from 'express';
import { listMine, markMineRead } from '../controllers/notificationController';
import { requireClient } from '../middleware/auth';

const router = Router();

router.use(requireClient);
router.get('/', listMine);
router.post('/read', markMineRead);

export default router;
