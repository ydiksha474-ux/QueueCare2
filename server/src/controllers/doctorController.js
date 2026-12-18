import { Doctor } from '../models/Doctor.js';
import { emitBoardUpdated } from '../sockets/queueSocket.js';
import { getDoctorLiveBoard } from '../services/queueService.js';
import { AppError } from '../utils/AppError.js';

export async function listDoctors(req, res, next) {
  try {
    const includeInactive =
      req.query.includeInactive === 'true' && req.user?.role === 'admin';
    const filter = includeInactive ? {} : { isActive: true };
    const doctors = await Doctor.find(filter).sort({ name: 1 }).lean();
    res.json({ success: true, doctors });
  } catch (err) {
    next(err);
  }
}

export async function createDoctor(req, res, next) {
  try {
    const doctor = await Doctor.create(req.body);
    res.status(201).json({ success: true, doctor });
  } catch (err) {
    next(err);
  }
}

export async function updateDoctor(req, res, next) {
  try {
    const { id } = req.params;
    const isAdmin = req.user.role === 'admin';

    const updates = isAdmin
      ? req.body
      : {
          ...(typeof req.body.isPaused === 'boolean' ? { isPaused: req.body.isPaused } : {}),
          ...(typeof req.body.isAcceptingWalkIns === 'boolean'
            ? { isAcceptingWalkIns: req.body.isAcceptingWalkIns }
            : {}),
        };

    const doctor = await Doctor.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    }).lean();

    if (!doctor) {
      throw new AppError('Doctor not found.', 404);
    }

    if (doctor.isActive) {
      const board = await getDoctorLiveBoard(doctor._id);
      emitBoardUpdated(req.app.get('io'), doctor._id, board);
    }

    res.json({ success: true, doctor });
  } catch (err) {
    next(err);
  }
}
