import mongoose from 'mongoose';

// A "forgot password" code. Kept apart from Otp (which verifies a phone or email),
// so a verification code can never be used to reset a password, or the other way round.
// We never store the code itself, only a keyed hash of it.
const passwordResetSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },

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

passwordResetSchema.index({ deleteAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('PasswordReset', passwordResetSchema);
