import bcrypt from 'bcryptjs';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { Counter } from './models/Counter.js';
import { Doctor } from './models/Doctor.js';
import { QueueEntry } from './models/QueueEntry.js';
import { User } from './models/User.js';
import { toDateKey } from './utils/dateKey.js';

async function seed() {
  await connectDB(env.mongoUri);
  console.log('Connected to MongoDB for seeding...');

  await Promise.all([
    User.deleteMany({}),
    Doctor.deleteMany({}),
    QueueEntry.deleteMany({}),
    Counter.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash('Demo@123', 10);

  const [admin, staff, patientA, patientB] = await User.create([
    {
      name: 'Clinic Admin',
      email: 'admin@queuecare.demo',
      phone: '9800000001',
      passwordHash,
      role: 'admin',
    },
    {
      name: 'Reception Desk',
      email: 'staff@queuecare.demo',
      phone: '9800000002',
      passwordHash,
      role: 'staff',
    },
    {
      name: 'Aarav Sharma',
      email: 'patient@queuecare.demo',
      phone: '9800000003',
      passwordHash,
      role: 'patient',
    },
    {
      name: 'Priya Verma',
      email: 'priya@queuecare.demo',
      phone: '9800000004',
      passwordHash,
      role: 'patient',
    },
  ]);

  const doctors = await Doctor.create([
    {
      userId: staff._id,
      name: 'Dr. Ananya Mehta',
      specialty: 'General Medicine',
      roomNumber: 'Room 101',
      consultationAvgMinutes: 10,
      workingHours: { startTime: '09:00', endTime: '17:00', slotDurationMinutes: 15 },
      isAcceptingWalkIns: true,
    },
    {
      name: 'Dr. Rohan Kulkarni',
      specialty: 'Pediatrics',
      roomNumber: 'Room 104',
      consultationAvgMinutes: 12,
      workingHours: { startTime: '10:00', endTime: '18:00', slotDurationMinutes: 20 },
      isAcceptingWalkIns: true,
    },
    {
      name: 'Dr. Sanya Kapoor',
      specialty: 'Dermatology',
      roomNumber: 'Room 202',
      consultationAvgMinutes: 15,
      workingHours: { startTime: '09:30', endTime: '16:30', slotDurationMinutes: 15 },
      isAcceptingWalkIns: true,
    },
  ]);

  const today = toDateKey();
  const now = Date.now();
  const drMehta = doctors[0];

  await QueueEntry.create([
    {
      doctorId: drMehta._id,
      patientId: patientB._id,
      patientName: patientB.name,
      patientPhone: patientB.phone,
      dateKey: today,
      entryType: 'appointment',
      slotTime: '09:30',
      tokenNumber: 1,
      status: 'completed',
      symptoms: 'Seasonal cold and mild fever',
      checkedInAt: new Date(now - 55 * 60000),
      calledAt: new Date(now - 45 * 60000),
      completedAt: new Date(now - 36 * 60000),
    },
    {
      doctorId: drMehta._id,
      patientName: 'Vikram Joshi',
      patientPhone: '9811122233',
      dateKey: today,
      entryType: 'walkin',
      tokenNumber: 2,
      status: 'completed',
      symptoms: 'Routine blood pressure follow-up',
      checkedInAt: new Date(now - 40 * 60000),
      calledAt: new Date(now - 34 * 60000),
      completedAt: new Date(now - 23 * 60000),
    },
    {
      doctorId: drMehta._id,
      patientName: 'Neha Gupta',
      patientPhone: '9811144455',
      dateKey: today,
      entryType: 'walkin',
      tokenNumber: 3,
      status: 'in_consultation',
      symptoms: 'Persistent headache',
      checkedInAt: new Date(now - 25 * 60000),
      calledAt: new Date(now - 6 * 60000),
    },
    {
      doctorId: drMehta._id,
      patientId: patientA._id,
      patientName: patientA.name,
      patientPhone: patientA.phone,
      dateKey: today,
      entryType: 'appointment',
      slotTime: '11:00',
      tokenNumber: 4,
      status: 'waiting',
      symptoms: 'Throat infection checkup',
      checkedInAt: new Date(now - 12 * 60000),
    },
    {
      doctorId: drMehta._id,
      patientName: 'Kabir Nair',
      patientPhone: '9811166677',
      dateKey: today,
      entryType: 'walkin',
      tokenNumber: 5,
      status: 'waiting',
      symptoms: 'Annual health review',
      checkedInAt: new Date(now - 5 * 60000),
    },
  ]);

  await Counter.create({
    _id: `queue:${drMehta._id}:${today}`,
    seq: 5,
  });

  console.log('Seed completed!');
  console.log('Demo accounts (password: Demo@123):');
  console.log(`- Admin:   ${admin.email}`);
  console.log(`- Staff:   ${staff.email}`);
  console.log(`- Patient: ${patientA.email}`);
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
