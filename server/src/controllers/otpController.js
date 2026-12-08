import crypto from 'node:crypto';
import { Otp, User } from '../models/index.js';
import { sendSms, sendEmail, isDemoChannel } from '../services/notify.js';
import { maskPhone, maskEmail } from '../utils/mask.js';

const CODE_TTL_MS = 10 * 60 * 1000; // a code works for 10 minutes
const RESEND_AFTER_MS = 60 * 1000; // wait 1 minute before asking again
const MAX_ATTEMPTS = 5; // wrong guesses allowed per code
const MAX_SENDS_PER_DAY = 5; // codes per channel per 24 hours
const DAY_MS = 24 * 60 * 60 * 1000;

const VERIFIED_FIELD = { phone: 'phoneVerified', email: 'emailVerified' };

// Keyed hash (HMAC): even with a copy of the database, codes can't be read back
const hashCode = (userId, channel, code) =>
  crypto
    .createHmac('sha256', process.env.JWT_SECRET)
    .update(`${userId}:${channel}:${code}`)
    .digest('hex');

// Constant-time comparison so response timing doesn't leak how close a guess was
const sameHash = (a, b) =>
  a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

// POST /api/auth/otp/send   body: { channel: 'phone' | 'email' }
export const sendOtp = async (req, res) => {
  const { channel } = req.body;
  const user = req.user;

  if (user[VERIFIED_FIELD[channel]]) {
    return res.status(400).json({ message: 'This is already verified' });
  }

  const target = channel === 'phone' ? user.phone : user.email;
  if (!target) {
    return res.status(400).json({ message: 'There is no email on this account' });
  }

  const now = Date.now();
  let otp = await Otp.findOne({ user: user._id, channel });

  if (otp) {
    const waitMs = otp.lastSentAt.getTime() + RESEND_AFTER_MS - now;
    if (waitMs > 0) {
      const seconds = Math.ceil(waitMs / 1000);
      return res
        .status(429)
        .json({ message: `Please wait ${seconds} seconds before asking for a new code`, retryAfterSeconds: seconds });
    }
    if (now - otp.windowStartedAt.getTime() >= DAY_MS) {
      otp.windowStartedAt = new Date(now);
      otp.sendCount = 0;
    }
    if (otp.sendCount >= MAX_SENDS_PER_DAY) {
      return res.status(429).json({ message: 'Too many codes requested today. Please try again tomorrow.' });
    }
  } else {
    otp = new Otp({ user: user._id, channel, windowStartedAt: new Date(now), sendCount: 0 });
  }

  // 6-digit code from a cryptographically secure random source
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  const text = `Your FikrNot verification code is ${code}. It expires in 10 minutes. Do not share it with anyone.`;

  // Send first; only save if sending worked (so a failed send doesn't start the resend timer)
  try {
    if (channel === 'phone') {
      await sendSms(target, text);
    } else {
      await sendEmail({
        to: target,
        subject: 'Your FikrNot verification code',
        text,
        html: `<p>Your FikrNot verification code is</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p><p>It expires in 10 minutes. Do not share it with anyone.</p>`,
      });
    }
  } catch (error) {
    console.error('OTP delivery failed:', error.message);
    return res.status(502).json({ message: 'Could not send the code right now. Please try again.' });
  }

  otp.codeHash = hashCode(user._id, channel, code);
  otp.expiresAt = new Date(now + CODE_TTL_MS);
  otp.attempts = 0;
  otp.lastSentAt = new Date(now);
  otp.sendCount += 1;
  otp.deleteAt = new Date(Math.max(otp.windowStartedAt.getTime() + DAY_MS, now + CODE_TTL_MS));
  await otp.save();

  res.json({
    message: `Code sent to ${channel === 'phone' ? maskPhone(target) : maskEmail(target)}`,
    expiresInSeconds: CODE_TTL_MS / 1000,
    resendInSeconds: RESEND_AFTER_MS / 1000,
    // Demo mode only: nothing was really sent, so show the code in the app (clearly labelled there)
    ...(isDemoChannel(channel) && { demoCode: code }),
  });
};

// POST /api/auth/otp/verify   body: { channel, code }
export const verifyOtp = async (req, res) => {
  const { channel, code } = req.body;
  const user = req.user;
  const field = VERIFIED_FIELD[channel];

  if (user[field]) return res.json({ message: 'Already verified', user });

  const otp = await Otp.findOne({ user: user._id, channel });
  if (!otp || otp.expiresAt.getTime() < Date.now()) {
    return res.status(400).json({ message: 'This code has expired. Please request a new one.' });
  }
  if (otp.attempts >= MAX_ATTEMPTS) {
    return res.status(429).json({ message: 'Too many wrong attempts. Please request a new code.' });
  }

  if (!sameHash(hashCode(user._id, channel, code), otp.codeHash)) {
    otp.attempts += 1;
    await otp.save();
    const left = MAX_ATTEMPTS - otp.attempts;
    const message =
      left > 0 ? `Wrong code. ${left} ${left === 1 ? 'try' : 'tries'} left.` : 'Too many wrong attempts. Please request a new code.';
    return res.status(400).json({ message, errors: [{ field: 'code', message }] });
  }

  // Correct: mark verified and throw the code away (single use)
  const updated = await User.findByIdAndUpdate(user._id, { $set: { [field]: true } }, { new: true });
  await Otp.deleteOne({ _id: otp._id });

  res.json({ message: 'Verified', user: updated });
};
