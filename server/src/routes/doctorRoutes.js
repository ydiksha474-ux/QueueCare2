import { Router } from 'express';
import {
  createDoctor,
  listDoctors,
  updateDoctor,
} from '../controllers/doctorController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { doctorCreateSchema, doctorUpdateSchema } from '../validators/schemas.js';

const router = Router();

router.get('/', listDoctors);
router.post('/', requireAuth, requireRole('admin'), validate(doctorCreateSchema), createDoctor);
router.patch(
  '/:id',
  requireAuth,
  requireRole('staff', 'admin'),
  validate(doctorUpdateSchema),
  updateDoctor
);

export default router;
