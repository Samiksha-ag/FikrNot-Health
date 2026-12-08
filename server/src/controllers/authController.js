import bcrypt from 'bcrypt';
import { User } from '../models/index.js';
import { signToken } from '../utils/token.js';
import { normalizePhone, isValidPhone } from '../utils/phone.js';

const SALT_ROUNDS = 10;

// Used when the account doesn't exist, so a wrong ID and a wrong password
// take about the same time (attackers can't time the response to find real users)
const DUMMY_HASH = await bcrypt.hash('fikrnot-dummy-password', SALT_ROUNDS);

// POST /api/auth/signup
export const signup = async (req, res) => {
  const { name, phone, password, role, preferredLanguage } = req.body;
  const email = req.body.email || undefined; // empty string -> no email

  if (await User.exists({ phone })) {
    return res.status(409).json({
      message: 'An account with this mobile number already exists',
      errors: [{ field: 'phone', message: 'This mobile number is already registered' }],
    });
  }
  if (email && (await User.exists({ email }))) {
    return res.status(409).json({
      message: 'An account with this email already exists',
      errors: [{ field: 'email', message: 'This email is already registered' }],
    });
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await User.create({
    name,
    phone,
    email,
    passwordHash,
    role: role || 'patient',
    preferredLanguage,
  });

  res.status(201).json({ token: signToken(user), user });
};

// POST /api/auth/login   body: { identifier: "<mobile or email>", password }
export const login = async (req, res) => {
  const { identifier, password } = req.body;

  // Decide whether the person typed a phone number or an email
  const phone = normalizePhone(identifier);
  const query = isValidPhone(phone) ? { phone } : { email: identifier.toLowerCase() };

  // passwordHash has select:false in the model, so we ask for it explicitly here
  const user = await User.findOne(query).select('+passwordHash');
  const passwordOk = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);

  // Same message for both cases - don't reveal which accounts exist
  if (!user || !passwordOk) {
    return res.status(401).json({ message: 'Invalid mobile number/email or password' });
  }

  res.json({ token: signToken(user), user });
};

// GET /api/auth/me  (protected)
export const getMe = async (req, res) => {
  res.json({ user: req.user });
};
