import { User } from '../models/User.js';
import {
  callNextPatient,
  createQueueEntry,
  getDoctorLiveBoard,
  getPatientEntries,
  transitionEntryStatus,
} from '../services/queueService.js';
import { emitBoardUpdated } from '../sockets/queueSocket.js';
import { toDateKey } from '../utils/dateKey.js';

export async function getBoard(req, res, next) {
  try {
    const { doctorId } = req.params;
    const dateKey = req.query.dateKey || toDateKey();
    const board = await getDoctorLiveBoard(doctorId, dateKey);
    res.json({ success: true, board });
  } catch (err) {
    next(err);
  }
}

export async function joinOrBook(req, res, next) {
  try {
    const isStaffAction = req.user.role === 'staff' || req.user.role === 'admin';
    const userDoc = await User.findById(req.user.id).lean();

    const patientName =
      isStaffAction && req.body.patientName
        ? req.body.patientName
        : userDoc?.name || req.user.name;

    const patientPhone =
      isStaffAction && req.body.patientPhone
        ? req.body.patientPhone
        : userDoc?.phone || req.body.patientPhone || '';

    const entry = await createQueueEntry({
      doctorId: req.body.doctorId,
      patientId: isStaffAction && req.body.patientName ? null : req.user.id,
      patientName,
      patientPhone,
      dateKey: req.body.dateKey || toDateKey(),
      entryType: req.body.entryType,
      slotTime: req.body.slotTime || null,
      priority: req.body.priority || 'normal',
      symptoms: req.body.symptoms || '',
      isStaffAction,
    });

    const board = await getDoctorLiveBoard(entry.doctorId, entry.dateKey);
    emitBoardUpdated(req.app.get('io'), entry.doctorId, board);

    res.status(201).json({ success: true, entry, board });
  } catch (err) {
    next(err);
  }
}

export async function callNext(req, res, next) {
  try {
    const { doctorId } = req.params;
    const dateKey = req.body.dateKey || toDateKey();
    const result = await callNextPatient(doctorId, dateKey, {
      completeCurrent: Boolean(req.body.completeCurrent),
    });

    const board = await getDoctorLiveBoard(doctorId, dateKey);
    emitBoardUpdated(req.app.get('io'), doctorId, board);

    res.json({ success: true, ...result, board });
  } catch (err) {
    next(err);
  }
}

export async function updateStatus(req, res, next) {
  try {
    const { entryId } = req.params;
    const entry = await transitionEntryStatus({
      entryId,
      nextStatus: req.body.status,
      actor: req.user,
      notes: req.body.notes,
    });

    const board = await getDoctorLiveBoard(entry.doctorId, entry.dateKey);
    emitBoardUpdated(req.app.get('io'), entry.doctorId, board);

    res.json({ success: true, entry, board });
  } catch (err) {
    next(err);
  }
}

export async function myEntries(req, res, next) {
  try {
    const entries = await getPatientEntries(req.user.id);
    res.json({ success: true, entries });
  } catch (err) {
    next(err);
  }
}
