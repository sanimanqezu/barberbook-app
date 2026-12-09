import { Router } from 'express';
import { getServices, createService, updateService, deleteService } from '../controllers/serviceController';
import { requireManager } from '../middleware/auth';

const router = Router();

router.get('/', getServices); // public
router.post('/', requireManager, createService);
router.put('/:id', requireManager, updateService);
router.delete('/:id', requireManager, deleteService);

export default router;
