import mongoose from 'mongoose';

const workingHoursSchema = new mongoose.Schema(
  {
    startTime: {
      type: String,
      default: '09:00',
    },
    endTime: {
      type: String,
      default: '17:00',
    },
    slotDurationMinutes: {
      type: Number,
      default: 15,
      min: 5,
      max: 60,
    },
  },
  { _id: false }
);

const doctorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    specialty: {
      type: String,
      required: true,
      trim: true,
    },
    roomNumber: {
      type: String,
      required: true,
      trim: true,
    },
    consultationAvgMinutes: {
      type: Number,
      default: 10,
      min: 2,
      max: 120,
    },
    workingHours: {
      type: workingHoursSchema,
      default: () => ({}),
    },
    isAcceptingWalkIns: {
      type: Boolean,
      default: true,
    },
    isPaused: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Doctor = mongoose.model('Doctor', doctorSchema);
