import bcrypt from 'bcrypt';
import { User, PasswordReset } from '../models/index.js';
import { sendEmail } from '../services/notify.js';
import { signToken } from '../utils/token.js';
import { normalizePhone, isValidPhone } from '../utils/phone.js';
import { CODE_TTL_MS, RESEND_AFTER_MS, MAX_ATTEMPTS, MAX_SENDS_PER_DAY, DAY_MS, newCode, hashCode, sameHash } from '../utils/codes.js';

const SALT_ROUNDS = 10;

// Same answer whether or not the account exists, so this form can't be used to find out
// who has an account on FikrNot
const GENERIC_SENT = {
  message: 'If this account has a verified email, we have sent a 6-digit code to it.',
  expiresInSeconds: CODE_TTL_MS / 1000,
  resendInSeconds: RESEND_AFTER_MS / 1000,
};
const WRONG_CODE = 'This code is wrong or has expired. Please check it or ask for a new code.';

// The person can type a mobile number or an email, like on the login page
const findAccount = (identifier) => {
  const phone = normalizePhone(identifier);
  return User.findOne(isValidPhone(phone) ? { phone } : { email: identifier.toLowerCase() });
};

// Reset codes only go to an email the person has proved they own (a typo'd, unverified email
// could belong to a stranger). Demo accounts are shared, so nobody may take one over.
const canResetByEmail = (user) => Boolean(user && !user.isDemo && user.email && user.emailVerified);

// Hash scope "userId:reset" keeps reset codes separate from verification codes
const resetHash = (userId, code) => hashCode(`${userId}:reset`, code);

// POST /api/auth/password/forgot   body: { identifier }
export const forgotPassword = async (req, res) => {
  const user = await findAccount(req.body.identifier);
  if (!canResetByEmail(user)) return res.json(GENERIC_SENT);

  const now = Date.now();
  let reset = await PasswordReset.findOne({ user: user._id });
  if (reset) {
    // Too soon or too many today: quietly skip (a different answer would reveal the account)
    if (now - reset.lastSentAt.getTime() < RESEND_AFTER_MS) return res.json(GENERIC_SENT);
    if (now - reset.windowStartedAt.getTime() >= DAY_MS) {
      reset.windowStartedAt = new Date(now);
      reset.sendCount = 0;
    }
    if (reset.sendCount >= MAX_SENDS_PER_DAY) return res.json(GENERIC_SENT);
  } else {
    reset = new PasswordReset({ user: user._id, windowStartedAt: new Date(now), sendCount: 0 });
  }

  const code = newCode();
  reset.codeHash = resetHash(user._id, code);
  reset.expiresAt = new Date(now + CODE_TTL_MS);
  reset.attempts = 0;
  reset.lastSentAt = new Date(now);
  reset.sendCount += 1;
  reset.deleteAt = new Date(Math.max(reset.windowStartedAt.getTime() + DAY_MS, now + CODE_TTL_MS));
  await reset.save();

  // Answer first and send in the background, so the response time doesn't show
  // whether an email was sent. The code is NEVER put in the response, even in demo mode.
  res.json(GENERIC_SENT);

  const text = `Your FikrNot password reset code is ${code}. It expires in 10 minutes. If you did not ask for this, ignore this email: your password has not changed.`;
  sendEmail({
    to: user.email,
    subject: 'Reset your FikrNot password',
    text,
    html: `<p>Your FikrNot password reset code is</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p><p>It expires in 10 minutes. Do not share it with anyone.</p><p>If you did not ask for this, ignore this email: your password has not changed.</p>`,
  }).catch(async (error) => {
    console.error('Password reset email failed:', error.message);
    // Nothing was delivered, so don't keep a code (or a resend wait) the person never got
    await PasswordReset.deleteOne({ _id: reset._id }).catch(() => {});
  });
};

// POST /api/auth/password/reset   body: { identifier, code, newPassword }
// On success the person is logged in, and every older login token stops working.
export const resetPassword = async (req, res) => {
  const { identifier, code, newPassword } = req.body;
  const user = await findAccount(identifier);
  const reset = canResetByEmail(user) ? await PasswordReset.findOne({ user: user._id }) : null;

  if (!reset || reset.expiresAt.getTime() < Date.now()) {
    return res.status(400).json({ message: WRONG_CODE, errors: [{ field: 'code', message: WRONG_CODE }] });
  }
  if (reset.attempts >= MAX_ATTEMPTS) {
    return res.status(429).json({ message: 'Too many wrong attempts. Please ask for a new code.' });
  }
  if (!sameHash(resetHash(user._id, code), reset.codeHash)) {
    reset.attempts += 1;
    await reset.save();
    const left = MAX_ATTEMPTS - reset.attempts;
    const message = left > 0 ? `Wrong code. ${left} ${left === 1 ? 'try' : 'tries'} left.` : 'Too many wrong attempts. Please ask for a new code.';
    return res.status(400).json({ message, errors: [{ field: 'code', message }] });
  }

  // Correct code: single use, so throw it away before changing anything
  await PasswordReset.deleteOne({ _id: reset._id });

  // Start of the current second: tokens are stamped in whole seconds, so the new token
  // below stays valid while every token made before the reset is refused (middleware/auth.js)
  const passwordChangedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
  const updated = await User.findByIdAndUpdate(
    user._id,
    { $set: { passwordHash: await bcrypt.hash(newPassword, SALT_ROUNDS), passwordChangedAt } },
    { new: true }
  );

  // Tell the owner, in case it wasn't them
  sendEmail({
    to: user.email,
    subject: 'Your FikrNot password was changed',
    text: 'Your FikrNot password was just changed. If this was not you, reset it again from the login page and report it to us.',
  }).catch((error) => console.error('Password changed email failed:', error.message));

  res.json({ message: 'Password changed', token: signToken(updated), user: updated });
};
