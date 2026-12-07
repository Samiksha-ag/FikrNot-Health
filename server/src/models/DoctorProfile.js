import mongoose from 'mongoose';
import { fileSchema, timingSchema } from './shared.js';
import { SPECIALTIES, LANGUAGES, GENDERS, VERIFICATION_STATUS, WEEK_DAYS } from '../constants.js';

const doctorProfileSchema = new mongoose.Schema(
  {
    // One profile per doctor account
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },

    // Medical registration - admin checks this against the NMC register
    registrationNumber: { type: String, required: true, trim: true },
    stateCouncil: { type: String, required: true, trim: true },
    qualification: { type: String, required: true, trim: true }, // e.g. MBBS, MD

    specialty: { type: String, enum: SPECIALTIES, required: true },
    fee: { type: Number, required: true, min: 0, max: 5000 },
    languages: [{ type: String, enum: LANGUAGES }],
    gender: { type: String, enum: GENDERS, required: true },
    timings: {
      type: [timingSchema],
      validate: {
        validator: (list) => list.every((t) => WEEK_DAYS.includes(t.day)),
        message: 'Invalid day in timings',
      },
    },

    // Identity: we only ever store the LAST 4 digits of Aadhaar, never the full number
    aadhaarLast4: { type: String, required: true, match: [/^\d{4}$/, 'Only the last 4 digits'] },
    documents: {
      maskedAadhaar: { type: fileSchema, required: true },
      selfie: { type: fileSchema, required: true },
    },

    // Verification workflow
    verificationStatus: { type: String, enum: VERIFICATION_STATUS, default: 'pending' },
    rejectionReason: { type: String, trim: true, maxlength: 500 },
    verifiedAt: Date,
    reVerifyBy: Date, // verification expires; admin re-checks after this date

    // Updated from reviews (Day 4)
    ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

// Patient search only looks at verified doctors - index makes that filter fast
doctorProfileSchema.index({ verificationStatus: 1, specialty: 1, fee: 1 });

export default mongoose.model('DoctorProfile', doctorProfileSchema);
