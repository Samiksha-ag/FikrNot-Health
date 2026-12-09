import { Otp, User } from '../models/index.js';
import { sendSms, sendEmail, isDemoChannel } from '../services/notify.js';
import { maskPhone, maskEmail } from '../utils/mask.js';
import {
  CODE_TTL_MS,
  RESEND_AFTER_MS,
  MAX_ATTEMPTS,
  MAX_SENDS_PER_DAY,
  DAY_MS,
  newCode,
  hashCode as hashScoped,
  sameHash,
} from '../utils/codes.js';

const VERIFIED_FIELD = { phone: 'phoneVerified', email: 'emailVerified' };

// Hash input stays "userId:channel:code", so codes sent before this change still work
const hashCode = (userId, channel, code) => hashScoped(`${userId}:${channel}`, code);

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

  const code = newCode();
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
