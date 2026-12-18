import { Router } from 'express';
import {
  callNext,
  getBoard,
  joinOrBook,
  myEntries,
  updateStatus,
} from '../controllers/queueController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  callNextSchema,
  queueJoinSchema,
  statusTransitionSchema,
} from '../validators/schemas.js';

const router = Router();

router.get('/board/:doctorId', getBoard);
router.get('/my-entries', requireAuth, myEntries);
router.post('/entries', requireAuth, validate(queueJoinSchema), joinOrBook);
router.post(
  '/doctors/:doctorId/call-next',
  requireAuth,
  requireRole('staff', 'admin'),
  validate(callNextSchema),
  callNext
);
router.patch(
  '/entries/:entryId/status',
  requireAuth,
  validate(statusTransitionSchema),
  updateStatus
);

export default router;
