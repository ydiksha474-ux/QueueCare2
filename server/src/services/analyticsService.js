import { Doctor } from '../models/Doctor.js';
import { QueueEntry } from '../models/QueueEntry.js';
import { toDateKey } from '../utils/dateKey.js';

/**
 * Aggregates clinic-wide operational metrics for a given date using MongoDB pipelines.
 */
export async function getDailyAnalytics(dateKey = toDateKey()) {
  const [statusCounts, durationStats, hourlyLoad, doctorBreakdown, totalDoctors] =
    await Promise.all([
      QueueEntry.aggregate([
        { $match: { dateKey } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      QueueEntry.aggregate([
        {
          $match: {
            dateKey,
            status: 'completed',
            calledAt: { $ne: null },
            completedAt: { $ne: null },
          },
        },
        {
          $project: {
            waitMinutes: {
              $divide: [{ $subtract: ['$calledAt', '$checkedInAt'] }, 60000],
            },
            consultMinutes: {
              $divide: [{ $subtract: ['$completedAt', '$calledAt'] }, 60000],
            },
          },
        },
        {
          $group: {
            _id: null,
            avgWaitMinutes: { $avg: '$waitMinutes' },
            avgConsultMinutes: { $avg: '$consultMinutes' },
          },
        },
      ]),
      QueueEntry.aggregate([
        { $match: { dateKey } },
        {
          $group: {
            _id: { $hour: '$checkedInAt' },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      QueueEntry.aggregate([
        { $match: { dateKey } },
        {
          $group: {
            _id: '$doctorId',
            total: { $sum: 1 },
            waiting: {
              $sum: { $cond: [{ $eq: ['$status', 'waiting'] }, 1, 0] },
            },
            completed: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
            },
          },
        },
        {
          $lookup: {
            from: 'doctors',
            localField: '_id',
            foreignField: '_id',
            as: 'doctor',
          },
        },
        { $unwind: '$doctor' },
        {
          $project: {
            doctorId: '$_id',
            name: '$doctor.name',
            specialty: '$doctor.specialty',
            roomNumber: '$doctor.roomNumber',
            total: 1,
            waiting: 1,
            completed: 1,
          },
        },
        { $sort: { total: -1 } },
      ]),
      Doctor.countDocuments({ isActive: true }),
    ]);

  const byStatus = {
    waiting: 0,
    in_consultation: 0,
    completed: 0,
    skipped: 0,
    cancelled: 0,
  };

  for (const row of statusCounts) {
    byStatus[row._id] = row.count;
  }

  const totalVisits = Object.values(byStatus).reduce((sum, val) => sum + val, 0);

  return {
    dateKey,
    totalDoctors,
    totalVisits,
    byStatus,
    avgWaitMinutes: durationStats[0]
      ? Math.max(0, Math.round(durationStats[0].avgWaitMinutes))
      : 0,
    avgConsultMinutes: durationStats[0]
      ? Math.max(0, Math.round(durationStats[0].avgConsultMinutes))
      : 0,
    hourlyLoad: hourlyLoad.map((item) => ({
      hour: `${String(item._id).padStart(2, '0')}:00`,
      count: item.count,
    })),
    doctorBreakdown,
  };
}
