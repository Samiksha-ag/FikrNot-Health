import mongoose from 'mongoose';
import { ROLES, LANGUAGES } from '../constants.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email'],
    },
    // Never returned in queries unless explicitly asked for with .select('+passwordHash')
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'patient' },
    // Indian mobile number, 10 digits starting 6-9 (optional for now)
    phone: { type: String, trim: true, match: [/^[6-9]\d{9}$/, 'Invalid mobile number'] },
    preferredLanguage: { type: String, enum: LANGUAGES, default: 'en' },
  },
  { timestamps: true }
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
