import rateLimit from 'express-rate-limit';

// Login / signup: max 20 attempts per IP every 15 minutes (stops password guessing)
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please wait 15 minutes and try again.' },
});

// OTP send/verify: an extra IP-level limit on top of the per-user limits in the controller
export const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please wait 15 minutes and try again.' },
});

// Booking requests: max 20 per IP per hour (on top of the per-patient limits in the controller)
export const bookingLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many booking attempts. Please try again in an hour.' },
});

// Public doctor search: generous, but stops scraping the whole doctor list in a loop
export const searchLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 150,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many searches. Please wait a few minutes.' },
});
