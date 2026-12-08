import mongoose from 'mongoose';

// One-time codes for verifying a user's mobile number or email.
// We never store the code itself, only a keyed hash of it.
const otpSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    channel: { type: String, enum: ['phone', 'email'], required: true },

    codeHash: { type: String, required: true },
    expiresAt: { type: Date, required: true }, // code stops working after this
    attempts: { type: Number, default: 0 }, // wrong guesses for the current code

    // Resend limits
    lastSentAt: { type: Date, required: true },
    sendCount: { type: Number, default: 0 }, // codes sent in the current 24h window
    windowStartedAt: { type: Date, required: true },

    // MongoDB deletes the record automatically after this time (TTL index below)
    deleteAt: { type: Date, required: true },
  },
  { timestamps: true }
);

// One active record per user per channel
otpSchema.index({ user: 1, channel: 1 }, { unique: true });
// TTL index: auto-clean old records, no cron job needed
otpSchema.index({ deleteAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('Otp', otpSchema);
