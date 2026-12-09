import mongoose from 'mongoose';
import { fileSchema, timingSchema } from './shared.js';
import {
  SPECIALTIES,
  DOCTOR_LANGUAGES,
  GENDERS,
  VERIFICATION_STATUS,
  WEEK_DAYS,
  STATE_COUNCILS,
} from '../constants.js';

const doctorProfileSchema = new mongoose.Schema(
  {
    // One profile per doctor account
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },

    // Medical registration - admin checks this against the NMC register
    registrationNumber: { type: String, required: true, trim: true, maxlength: 30 },
    stateCouncil: { type: String, required: true, enum: STATE_COUNCILS },
    qualification: { type: String, required: true, trim: true, maxlength: 100 }, // e.g. MBBS, MD

    specialty: { type: String, enum: SPECIALTIES, required: true },
    fee: { type: Number, required: true, min: 0, max: 5000 },
    languages: {
      type: [{ type: String, enum: DOCTOR_LANGUAGES }],
      validate: { validator: (list) => list.length > 0, message: 'Pick at least one language' },
    },
    gender: { type: String, enum: GENDERS, required: true },
    timings: {
      type: [timingSchema],
      validate: {
        validator: (list) => list.every((t) => WEEK_DAYS.includes(t.day) && t.open < t.close),
        message: 'Invalid timings',
      },
    },

    // Identity: we only ever store the LAST 4 digits of Aadhaar, never the full number
    aadhaarLast4: { type: String, required: true, match: [/^\d{4}$/, 'Only the last 4 digits'] },
    documents: {
      maskedAadhaar: { type: fileSchema, required: true }, // private
      selfie: { type: fileSchema, required: true }, // private
    },

    // Verification workflow
    verificationStatus: { type: String, enum: VERIFICATION_STATUS, default: 'pending' },
    rejectionReason: { type: String, trim: true, maxlength: 500 },
    suspensionReason: { type: String, trim: true, maxlength: 500 },
    submittedAt: { type: Date, default: Date.now },
    verifiedAt: Date,
    reVerifyBy: Date, // verification expires; admin re-checks after this date

    // Updated from reviews (Day 4)
    ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },

    // Sample data created by scripts/seedDemo.js. Shown with a "Demo" badge, never a real doctor.
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Patient search only looks at verified doctors - index makes that filter fast
doctorProfileSchema.index({ verificationStatus: 1, specialty: 1, fee: 1 });
// Admin queue: oldest pending applications first
doctorProfileSchema.index({ verificationStatus: 1, submittedAt: 1 });

export default mongoose.model('DoctorProfile', doctorProfileSchema);
