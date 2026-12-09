import { Router } from 'express';
import { register, login, me } from '../controllers/authController';
import { requireClient } from '../middleware/auth';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', requireClient, me);

export default router;
