import { Router } from 'express';
import { dailyAnalytics } from '../controllers/analyticsController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/daily', requireAuth, requireRole('staff', 'admin'), dailyAnalytics);

export default router;
