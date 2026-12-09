import rateLimit from 'express-rate-limit';

// Login / signup: max 20 attempts per IP every 15 minutes (stops password guessing)
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please wait 15 minutes and try again.' },
});

// Forgot / reset password: 20 per IP every 15 minutes (many mobile users share one IP), on top
// of the per-account limits in the controller: 1 code a minute, 5 a day, 5 guesses per code
export const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please wait 15 minutes and try again.' },
});

// One-click demo login: each patient demo creates a temporary account, so keep it modest
export const demoLoginLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many demo logins. Please try again in an hour.' },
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

// Reviews and complaints: 20 per IP per hour each. Kept generous because many mobile users
// share one IP address; the controllers also limit each patient (one review per visit,
// max 5 open complaints).
const feedbackLimiter = () =>
  rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many attempts. Please try again in an hour.' },
  });
export const reviewLimiter = feedbackLimiter();
export const complaintLimiter = feedbackLimiter();

// AI assistant: Gemini's free tier is shared by every user of the app, so it is limited twice.
// Per IP (before login is checked) and per patient account (after login).
export const aiIpLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'The assistant is busy. Please try again in an hour, or use the normal search.' },
});

export const aiUserLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  keyGenerator: (req) => `user:${req.user._id}`, // runs after protect, so req.user exists
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'You can ask the assistant 10 times an hour. Please use the normal search for now.' },
});

// App feedback: open to guests, so a tighter limit per IP
export const appFeedbackLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Thank you! You have sent a lot of feedback. Please try again in an hour.' },
});
