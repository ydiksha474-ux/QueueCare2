import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { Counter } from '../src/models/Counter.js';
import { Doctor } from '../src/models/Doctor.js';
import { QueueEntry } from '../src/models/QueueEntry.js';
import { User } from '../src/models/User.js';

let mongod;
let app;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app = createApp();
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Doctor.deleteMany({}),
    QueueEntry.deleteMany({}),
    Counter.deleteMany({}),
  ]);
});

async function createAccountAndLogin({ name, email, role = 'patient' }) {
  const passwordHash = await bcrypt.hash('Secret123', 10);
  await User.create({ name, email, passwordHash, role });
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'Secret123' });
  return { token: res.body.accessToken, user: res.body.user };
}

describe('QueueCare API Integration Tests', () => {
  it('registers a patient, creates a doctor as admin, and prevents patient from creating doctors', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Riya Patel',
      email: 'riya@example.com',
      phone: '9999999999',
      password: 'Password123',
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.user.role).toBe('patient');
    const patientToken = regRes.body.accessToken;

    const forbiddenRes = await request(app)
      .post('/api/doctors')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ name: 'Dr. Fake', specialty: 'ENT', roomNumber: '101' });
    expect(forbiddenRes.status).toBe(403);

    const { token: adminToken } = await createAccountAndLogin({
      name: 'Admin',
      email: 'admin@example.com',
      role: 'admin',
    });

    const docRes = await request(app)
      .post('/api/doctors')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Dr. Kavita Rao',
        specialty: 'Cardiology',
        roomNumber: 'Room 301',
        consultationAvgMinutes: 12,
      });
    expect(docRes.status).toBe(201);
    expect(docRes.body.doctor.name).toBe('Dr. Kavita Rao');
  });

  it('allocates sequential atomic tokens under concurrent walk-in requests', async () => {
    const doctor = await Doctor.create({
      name: 'Dr. Arjun',
      specialty: 'General',
      roomNumber: '102',
    });

    const p1 = await createAccountAndLogin({ name: 'P1', email: 'p1@example.com' });
    const p2 = await createAccountAndLogin({ name: 'P2', email: 'p2@example.com' });
    const p3 = await createAccountAndLogin({ name: 'P3', email: 'p3@example.com' });

    const results = await Promise.all(
      [p1, p2, p3].map((p) =>
        request(app)
          .post('/api/queue/entries')
          .set('Authorization', `Bearer ${p.token}`)
          .send({
            doctorId: doctor._id.toString(),
            entryType: 'walkin',
            symptoms: 'Fever',
          })
      )
    );

    results.forEach((res) => expect(res.status).toBe(201));
    const tokens = results.map((r) => r.body.entry.tokenNumber).sort((a, b) => a - b);
    expect(tokens).toEqual([1, 2, 3]);
  });

  it('prevents double-booking the same appointment slot with 409 Conflict', async () => {
    const doctor = await Doctor.create({
      name: 'Dr. Meera',
      specialty: 'Ortho',
      roomNumber: '105',
      workingHours: { startTime: '09:00', endTime: '12:00', slotDurationMinutes: 30 },
    });

    const p1 = await createAccountAndLogin({ name: 'P1', email: 'slot1@example.com' });
    const p2 = await createAccountAndLogin({ name: 'P2', email: 'slot2@example.com' });

    const first = await request(app)
      .post('/api/queue/entries')
      .set('Authorization', `Bearer ${p1.token}`)
      .send({
        doctorId: doctor._id.toString(),
        entryType: 'appointment',
        slotTime: '10:00',
      });
    expect(first.status).toBe(201);

    const conflict = await request(app)
      .post('/api/queue/entries')
      .set('Authorization', `Bearer ${p2.token}`)
      .send({
        doctorId: doctor._id.toString(),
        entryType: 'appointment',
        slotTime: '10:00',
      });
    expect(conflict.status).toBe(409);
  });

  it('prioritizes emergency walk-ins and enforces strict state machine transitions', async () => {
    const doctor = await Doctor.create({
      name: 'Dr. Sen',
      specialty: 'General',
      roomNumber: '108',
    });

    const patient = await createAccountAndLogin({
      name: 'Normal Patient',
      email: 'normal@example.com',
    });
    const staff = await createAccountAndLogin({
      name: 'Staff',
      email: 'staff@example.com',
      role: 'staff',
    });

    const normalRes = await request(app)
      .post('/api/queue/entries')
      .set('Authorization', `Bearer ${patient.token}`)
      .send({
        doctorId: doctor._id.toString(),
        entryType: 'walkin',
      });
    expect(normalRes.status).toBe(201);
    const normalId = normalRes.body.entry._id;

    const emergencyRes = await request(app)
      .post('/api/queue/entries')
      .set('Authorization', `Bearer ${staff.token}`)
      .send({
        doctorId: doctor._id.toString(),
        entryType: 'walkin',
        patientName: 'Emergency Case',
        priority: 'emergency',
      });
    expect(emergencyRes.status).toBe(201);
    const emergencyId = emergencyRes.body.entry._id;

    const callRes = await request(app)
      .post(`/api/queue/doctors/${doctor._id}/call-next`)
      .set('Authorization', `Bearer ${staff.token}`)
      .send({});
    expect(callRes.status).toBe(200);
    expect(callRes.body.called._id).toBe(emergencyId);

    // Invalid jump: waiting -> completed directly must fail with 400
    const badTransition = await request(app)
      .patch(`/api/queue/entries/${normalId}/status`)
      .set('Authorization', `Bearer ${staff.token}`)
      .send({ status: 'completed' });
    expect(badTransition.status).toBe(400);

    // Complete emergency and auto-call next
    const nextRes = await request(app)
      .post(`/api/queue/doctors/${doctor._id}/call-next`)
      .set('Authorization', `Bearer ${staff.token}`)
      .send({ completeCurrent: true });
    expect(nextRes.status).toBe(200);
    expect(nextRes.body.completedPrevious._id).toBe(emergencyId);
    expect(nextRes.body.called._id).toBe(normalId);
  });
});
