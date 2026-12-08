import mongoose from 'mongoose';
import { REVIEW_SCORES } from '../constants.js';

// 1-5 star score (whole stars only)
const score = {
  type: Number,
  required: true,
  min: 1,
  max: 5,
  validate: { validator: Number.isInteger, message: 'Score must be a whole number' },
};

// Reviews rate the visit experience, not "was I cured".
// Allowed only after a completed doctor visit (checked in reviewController).
const reviewSchema = new mongoose.Schema(
  {
    // One review per appointment
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', required: true, unique: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'DoctorProfile', required: true },

    behaviour: score,
    waitTime: score,
    explanation: score,
    feeFairness: score,
    // Average of the four scores, saved so we can sort and average quickly
    overall: { type: Number, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 500 },

    doctorReply: {
      text: { type: String, trim: true, maxlength: 500 },
      repliedAt: Date,
    },
  },
  { timestamps: true }
);

reviewSchema.pre('validate', function () {
  const total = REVIEW_SCORES.reduce((sum, key) => sum + (this[key] || 0), 0);
  this.overall = Math.round((total / REVIEW_SCORES.length) * 10) / 10;
});

// Show a doctor's latest reviews first
reviewSchema.index({ doctor: 1, createdAt: -1 });

export default mongoose.model('Review', reviewSchema);
