import crypto from 'node:crypto';

// One-time 6-digit codes (OTP and password reset).
// We never store a code, only a keyed hash (HMAC) of it: even with a copy of the
// database, codes can't be read back.

export const CODE_TTL_MS = 10 * 60 * 1000; // a code works for 10 minutes
export const RESEND_AFTER_MS = 60 * 1000; // wait 1 minute before asking again
export const MAX_ATTEMPTS = 5; // wrong guesses allowed per code
export const MAX_SENDS_PER_DAY = 5; // codes per 24 hours
export const DAY_MS = 24 * 60 * 60 * 1000;

// 6-digit code from a cryptographically secure random source
export const newCode = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');

// scope separates different uses, e.g. `${userId}:phone` or `${userId}:reset`
export const hashCode = (scope, code) => crypto.createHmac('sha256', process.env.JWT_SECRET).update(`${scope}:${code}`).digest('hex');

// Constant-time comparison so response timing doesn't leak how close a guess was
export const sameHash = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
