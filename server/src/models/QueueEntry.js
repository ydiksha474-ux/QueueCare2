import mongoose from 'mongoose';

export const QUEUE_STATUSES = [
  'waiting',
  'in_consultation',
  'completed',
  'skipped',
  'cancelled',
];

export const QUEUE_PRIORITIES = ['normal', 'emergency'];

const queueEntrySchema = new mongoose.Schema(
  {
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
      index: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    patientName: {
      type: String,
      required: true,
      trim: true,
    },
    patientPhone: {
      type: String,
      trim: true,
      default: '',
    },
    dateKey: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    entryType: {
      type: String,
      enum: ['appointment', 'walkin'],
      required: true,
    },
    slotTime: {
      type: String,
      default: null,
    },
    tokenNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    priority: {
      type: String,
      enum: QUEUE_PRIORITIES,
      default: 'normal',
    },
    status: {
      type: String,
      enum: QUEUE_STATUSES,
      default: 'waiting',
    },
    symptoms: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    checkedInAt: {
      type: Date,
      default: Date.now,
    },
    calledAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate token numbers for a doctor on the same day.
queueEntrySchema.index({ doctorId: 1, dateKey: 1, tokenNumber: 1 }, { unique: true });

// Prevent double-booking active appointment slots for the same doctor and date.
queueEntrySchema.index(
  { doctorId: 1, dateKey: 1, slotTime: 1 },
  {
    unique: true,
    partialFilterExpression: {
      slotTime: { $type: 'string' },
      status: { $in: ['waiting', 'in_consultation'] },
    },
  }
);

queueEntrySchema.index({ doctorId: 1, dateKey: 1, status: 1, priority: 1, tokenNumber: 1 });
queueEntrySchema.index({ patientId: 1, dateKey: 1 });

export const QueueEntry = mongoose.model('QueueEntry', queueEntrySchema);
