import mongoose from 'mongoose';
import { ROLES, LANGUAGES } from '../constants.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },

    // Mobile number is the main login ID: most of our users have a phone, not an email.
    // Stored as 10 digits, starting 6-9 (Indian mobile).
    phone: {
      type: String,
      required: true,
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Invalid mobile number'],
    },

    // Optional for patients, required for doctors / labs / medical stores / admins
    email: {
      type: String,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email'],
      required: [
        function () {
          return this.role !== 'patient';
        },
        'Email is required for doctors, labs, medical stores and admins',
      ],
    },

    // Set to true only after the user enters the OTP we sent
    phoneVerified: { type: Boolean, default: false },
    emailVerified: { type: Boolean, default: false },

    // Never returned in queries unless explicitly asked for with .select('+passwordHash')
    passwordHash: { type: String, required: true, select: false },
    // Set when the password is reset: login tokens made before this time stop working
    passwordChangedAt: Date,
    role: { type: String, enum: ROLES, default: 'patient' },
    preferredLanguage: { type: String, enum: LANGUAGES, default: 'en' },

    // Demo accounts (made by scripts/seedDemo.js or the "Try demo" buttons). They only see and
    // touch demo data, and can never book or review a real provider.
    isDemo: { type: Boolean, default: false },
    // One-click demo patients are temporary: deleted with their bookings after this time
    demoExpiresAt: Date,
  },
  { timestamps: true }
);

// Unique only when the field is present, so many patients can have no email.
// (A plain unique index would treat every missing email as the same value.)
userSchema.index(
  { phone: 1 },
  { unique: true, partialFilterExpression: { phone: { $type: 'string' } } }
);
userSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: 'string' } } }
);

// Extra safety: strip the hash from any JSON response even if it was selected
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('User', userSchema);
