import mongoose from 'mongoose';

// 1-5 star score
const score = { type: Number, required: true, min: 1, max: 5 };

// Reviews rate the visit experience, not "was I cured".
// Allowed only after a completed appointment (checked in the controller on Day 4).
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
    comment: { type: String, trim: true, maxlength: 500 },

    doctorReply: {
      text: { type: String, trim: true, maxlength: 500 },
      repliedAt: Date,
    },
  },
  { timestamps: true }
);

// Show a doctor's latest reviews first
reviewSchema.index({ doctor: 1, createdAt: -1 });

export default mongoose.model('Review', reviewSchema);
