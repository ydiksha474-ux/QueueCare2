import { z } from 'zod';
import { QUEUE_PRIORITIES, QUEUE_STATUSES } from '../models/QueueEntry.js';

const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Valid email is required'),
  phone: z.string().trim().max(20).optional().default(''),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const doctorCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  specialty: z.string().trim().min(2).max(80),
  roomNumber: z.string().trim().min(1).max(20),
  consultationAvgMinutes: z.number().int().min(2).max(120).optional().default(10),
  isAcceptingWalkIns: z.boolean().optional().default(true),
  workingHours: z
    .object({
      startTime: z.string().regex(timePattern, 'Use HH:MM 24h format').default('09:00'),
      endTime: z.string().regex(timePattern, 'Use HH:MM 24h format').default('17:00'),
      slotDurationMinutes: z.number().int().min(5).max(60).default(15),
    })
    .optional(),
});

export const doctorUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  specialty: z.string().trim().min(2).max(80).optional(),
  roomNumber: z.string().trim().min(1).max(20).optional(),
  consultationAvgMinutes: z.number().int().min(2).max(120).optional(),
  isAcceptingWalkIns: z.boolean().optional(),
  isPaused: z.boolean().optional(),
  isActive: z.boolean().optional(),
  workingHours: z
    .object({
      startTime: z.string().regex(timePattern, 'Use HH:MM 24h format'),
      endTime: z.string().regex(timePattern, 'Use HH:MM 24h format'),
      slotDurationMinutes: z.number().int().min(5).max(60),
    })
    .optional(),
});

export const queueJoinSchema = z.object({
  doctorId: z.string().trim().min(1, 'doctorId is required'),
  entryType: z.enum(['appointment', 'walkin']),
  slotTime: z.string().regex(timePattern, 'Use HH:MM format').nullable().optional(),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  symptoms: z.string().trim().max(300).optional().default(''),
  patientName: z.string().trim().min(2).max(80).optional(),
  patientPhone: z.string().trim().max(20).optional().default(''),
  priority: z.enum(QUEUE_PRIORITIES).optional().default('normal'),
});

export const statusTransitionSchema = z.object({
  status: z.enum(QUEUE_STATUSES),
  notes: z.string().trim().max(500).optional(),
});

export const callNextSchema = z.object({
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  completeCurrent: z.boolean().optional().default(false),
});
