import bcrypt from 'bcrypt';
import { User } from '../models/index.js';
import { signToken } from '../utils/token.js';

const SALT_ROUNDS = 10;

// Used when the email doesn't exist, so a wrong email and a wrong password
// take about the same time (attackers can't time the response to find real emails)
const DUMMY_HASH = await bcrypt.hash('fikrnot-dummy-password', SALT_ROUNDS);

// POST /api/auth/signup
export const signup = async (req, res) => {
  const { name, email, password, role, phone, preferredLanguage } = req.body;

  const exists = await User.exists({ email });
  if (exists) {
    return res.status(409).json({ message: 'An account with this email already exists' });
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await User.create({
    name,
    email,
    passwordHash,
    role: role || 'patient',
    phone: phone || undefined,
    preferredLanguage,
  });

  res.status(201).json({ token: signToken(user), user });
};

// POST /api/auth/login
export const login = async (req, res) => {
  const { email, password } = req.body;

  // passwordHash has select:false in the model, so we ask for it explicitly here
  const user = await User.findOne({ email }).select('+passwordHash');
  const passwordOk = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);

  // Same message for both cases - don't reveal which emails are registered
  if (!user || !passwordOk) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  res.json({ token: signToken(user), user });
};

// GET /api/auth/me  (protected)
export const getMe = async (req, res) => {
  res.json({ user: req.user });
};
