import mongoose from 'mongoose';
import { Counter } from '../models/Counter.js';
import { Doctor } from '../models/Doctor.js';
import { QueueEntry } from '../models/QueueEntry.js';
import { AppError } from '../utils/AppError.js';
import { generateSlots, toDateKey } from '../utils/dateKey.js';

export const ALLOWED_TRANSITIONS = {
  waiting: ['in_consultation', 'skipped', 'cancelled'],
  in_consultation: ['completed', 'skipped'],
  skipped: ['waiting', 'cancelled'],
  completed: [],
  cancelled: [],
};

/**
 * Atomically increments and returns the next sequential token number for a doctor on a given date.
 */
export async function getNextTokenNumber(doctorId, dateKey) {
  const counter = await Counter.findOneAndUpdate(
    { _id: `queue:${doctorId}:${dateKey}` },
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  );
  return counter.seq;
}

/**
 * Computes rolling average consultation duration (in minutes) from today's completed visits,
 * falling back to the doctor's configured baseline when fewer than 2 completed visits exist.
 */
export async function computeEstimatedAvgMinutes(doctor, dateKey) {
  const stats = await QueueEntry.aggregate([
    {
      $match: {
        doctorId: new mongoose.Types.ObjectId(doctor._id),
        dateKey,
        status: 'completed',
        calledAt: { $ne: null },
        completedAt: { $ne: null },
      },
    },
    {
      $project: {
        durationMinutes: {
          $divide: [{ $subtract: ['$completedAt', '$calledAt'] }, 60000],
        },
      },
    },
    {
      $group: {
        _id: null,
        avgDuration: { $avg: '$durationMinutes' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (!stats.length || stats[0].count < 2) {
    return doctor.consultationAvgMinutes;
  }

  const rounded = Math.round(stats[0].avgDuration);
  return Math.min(120, Math.max(2, rounded));
}

function sortQueue(a, b) {
  if (a.priority !== b.priority) {
    return a.priority === 'emergency' ? -1 : 1;
  }
  return a.tokenNumber - b.tokenNumber;
}

export async function getDoctorLiveBoard(doctorId, dateKey = toDateKey()) {
  const doctor = await Doctor.findById(doctorId).lean();
  if (!doctor || !doctor.isActive) {
    throw new AppError('Doctor not found.', 404);
  }

  const [entries, avgMinutes] = await Promise.all([
    QueueEntry.find({ doctorId, dateKey }).sort({ tokenNumber: 1 }).lean(),
    computeEstimatedAvgMinutes(doctor, dateKey),
  ]);

  const current = entries.find((e) => e.status === 'in_consultation') || null;
  const waiting = entries.filter((e) => e.status === 'waiting').sort(sortQueue);
  const skipped = entries.filter((e) => e.status === 'skipped');
  const completed = entries.filter((e) => e.status === 'completed');

  const waitingWithEta = waiting.map((entry, idx) => ({
    ...entry,
    position: idx + 1,
    estimatedWaitMinutes: (idx + (current ? 1 : 0)) * avgMinutes,
  }));

  const allSlots = generateSlots(doctor.workingHours);
  const bookedSlotSet = new Set(
    entries
      .filter(
        (e) =>
          e.slotTime &&
          (e.status === 'waiting' || e.status === 'in_consultation' || e.status === 'completed')
      )
      .map((e) => e.slotTime)
  );

  const slots = allSlots.map((time) => ({
    time,
    available: !bookedSlotSet.has(time),
  }));

  return {
    doctor,
    dateKey,
    avgConsultationMinutes: avgMinutes,
    current,
    waiting: waitingWithEta,
    skipped,
    completedCount: completed.length,
    slots,
  };
}

export async function createQueueEntry({
  doctorId,
  patientId = null,
  patientName,
  patientPhone = '',
  dateKey = toDateKey(),
  entryType,
  slotTime = null,
  priority = 'normal',
  symptoms = '',
  isStaffAction = false,
}) {
  const doctor = await Doctor.findById(doctorId);
  if (!doctor || !doctor.isActive) {
    throw new AppError('Doctor not found or inactive.', 404);
  }

  if (entryType === 'walkin' && !doctor.isAcceptingWalkIns && !isStaffAction) {
    throw new AppError('This doctor is not accepting online walk-in tokens right now.', 400);
  }

  if (priority === 'emergency' && !isStaffAction) {
    throw new AppError('Only clinic staff can mark an entry as emergency priority.', 403);
  }

  if (entryType === 'appointment') {
    if (!slotTime) {
      throw new AppError('slotTime is required when booking an appointment.', 400);
    }
    const validSlots = generateSlots(doctor.workingHours);
    if (!validSlots.includes(slotTime)) {
      throw new AppError('Selected slot is outside the doctor working hours.', 400);
    }

    const slotTaken = await QueueEntry.findOne({
      doctorId,
      dateKey,
      slotTime,
      status: { $in: ['waiting', 'in_consultation'] },
    }).lean();

    if (slotTaken) {
      throw new AppError('This appointment slot has already been booked.', 409);
    }
  }

  if (patientId && entryType === 'walkin' && !isStaffAction) {
    const existingActiveWalkIn = await QueueEntry.findOne({
      doctorId,
      patientId,
      dateKey,
      entryType: 'walkin',
      status: { $in: ['waiting', 'in_consultation'] },
    }).lean();

    if (existingActiveWalkIn) {
      throw new AppError(
        `You already have active token #${existingActiveWalkIn.tokenNumber} in this queue.`,
        409
      );
    }
  }

  const tokenNumber = await getNextTokenNumber(doctor._id, dateKey);

  try {
    const entry = await QueueEntry.create({
      doctorId: doctor._id,
      patientId,
      patientName,
      patientPhone,
      dateKey,
      entryType,
      slotTime: entryType === 'appointment' ? slotTime : null,
      tokenNumber,
      priority,
      symptoms,
      status: 'waiting',
    });

    return entry.toObject();
  } catch (err) {
    if (err?.code === 11000) {
      throw new AppError('Slot or token conflict detected. Please retry.', 409);
    }
    throw err;
  }
}

export async function callNextPatient(doctorId, dateKey = toDateKey(), { completeCurrent = false } = {}) {
  const doctor = await Doctor.findById(doctorId);
  if (!doctor || !doctor.isActive) {
    throw new AppError('Doctor not found.', 404);
  }

  const current = await QueueEntry.findOne({
    doctorId,
    dateKey,
    status: 'in_consultation',
  });

  if (current) {
    if (!completeCurrent) {
      throw new AppError(
        `Token #${current.tokenNumber} is currently in consultation. Complete or skip it first.`,
        409
      );
    }
    current.status = 'completed';
    current.completedAt = new Date();
    await current.save();
  }

  // 'emergency' sorts before 'normal' lexicographically.
  const nextCandidate = await QueueEntry.findOne({
    doctorId,
    dateKey,
    status: 'waiting',
  }).sort({ priority: 1, tokenNumber: 1 });

  if (!nextCandidate) {
    return {
      called: null,
      completedPrevious: current ? current.toObject() : null,
    };
  }

  const updated = await QueueEntry.findOneAndUpdate(
    { _id: nextCandidate._id, status: 'waiting' },
    { $set: { status: 'in_consultation', calledAt: new Date() } },
    { new: true }
  ).lean();

  if (!updated) {
    throw new AppError('Next token state changed concurrently. Please try again.', 409);
  }

  return {
    called: updated,
    completedPrevious: current ? current.toObject() : null,
  };
}

export async function transitionEntryStatus({ entryId, nextStatus, actor, notes }) {
  const entry = await QueueEntry.findById(entryId);
  if (!entry) {
    throw new AppError('Queue entry not found.', 404);
  }

  const isStaffOrAdmin = actor.role === 'staff' || actor.role === 'admin';
  if (!isStaffOrAdmin) {
    const isOwner = entry.patientId && entry.patientId.toString() === actor.id;
    if (!isOwner || nextStatus !== 'cancelled') {
      throw new AppError('You are not authorized to perform this status change.', 403);
    }
  }

  const allowed = ALLOWED_TRANSITIONS[entry.status] || [];
  if (!allowed.includes(nextStatus)) {
    throw new AppError(
      `Invalid status transition from '${entry.status}' to '${nextStatus}'.`,
      400
    );
  }

  if (nextStatus === 'in_consultation') {
    const activeConsultation = await QueueEntry.findOne({
      doctorId: entry.doctorId,
      dateKey: entry.dateKey,
      status: 'in_consultation',
      _id: { $ne: entry._id },
    }).lean();

    if (activeConsultation) {
      throw new AppError(
        `Token #${activeConsultation.tokenNumber} is already in consultation.`,
        409
      );
    }
    entry.calledAt = new Date();
  }

  if (nextStatus === 'completed') {
    entry.completedAt = new Date();
  }

  if (typeof notes === 'string') {
    entry.notes = notes;
  }

  entry.status = nextStatus;
  await entry.save();
  return entry.toObject();
}

export async function getPatientEntries(patientId) {
  const entries = await QueueEntry.find({ patientId })
    .populate('doctorId', 'name specialty roomNumber consultationAvgMinutes isPaused')
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();

  return entries;
}
