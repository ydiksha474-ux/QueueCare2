import mongoose from 'mongoose';

/**
 * Atomic per-doctor-per-day counter used to allocate unique sequential token numbers
 * without race conditions under concurrent requests.
 */
const counterSchema = new mongoose.Schema({
  _id: {
    type: String,
    required: true,
  },
  seq: {
    type: Number,
    default: 0,
  },
});

export const Counter = mongoose.model('Counter', counterSchema);
