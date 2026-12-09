import { User } from '../models/index.js';
import { verifyToken } from '../utils/token.js';

// protect: only logged-in users get through.
// Expects the header:  Authorization: Bearer <token>
export const protect = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Please log in' });
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    return res.status(401).json({ message: 'Session expired or invalid, please log in again' });
  }

  // Load the user fresh from the database so a deleted user or a changed role
  // is respected immediately (we don't blindly trust the role inside the token)
  const user = await User.findById(payload.id);
  if (!user) {
    return res.status(401).json({ message: 'Account not found, please log in again' });
  }
  if (issuedBeforePasswordChange(payload, user)) {
    return res.status(401).json({ message: 'Your password was changed, please log in again' });
  }

  req.user = user;
  next();
};

// After a password reset, tokens made earlier (e.g. on a lost phone) must stop working.
// JWT "iat" (issued at) is in seconds; passwordChangedAt is a whole second (see passwordController).
const issuedBeforePasswordChange = (payload, user) =>
  Boolean(user.passwordChangedAt && payload.iat * 1000 < user.passwordChangedAt.getTime());

// requireVerified: block actions until the user has verified the given channels.
// Example: router.post('/book', protect, requireVerified('phone'), handler)
const VERIFIED_FIELD = { phone: 'phoneVerified', email: 'emailVerified' };

export const requireVerified =
  (...channels) =>
  (req, res, next) => {
    const missing = channels.filter((channel) => !req.user?.[VERIFIED_FIELD[channel]]);
    if (missing.length) {
      return res.status(403).json({
        message: `Please verify your ${missing.join(' and ').replace('phone', 'mobile number')} first`,
        code: 'VERIFICATION_REQUIRED',
        missing,
      });
    }
    next();
  };

// authorize: only the given roles get through. Use after protect.
// Example: router.get('/pending', protect, authorize('admin'), handler)
export const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You do not have permission to do this' });
    }
    next();
  };

// optionalAuth: like protect, but guests are allowed too.
// A valid token sets req.user; no token (or a bad one) just continues as a guest.
export const optionalAuth = async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme === 'Bearer' && token) {
    try {
      const payload = verifyToken(token);
      const user = await User.findById(payload.id);
      if (user && !issuedBeforePasswordChange(payload, user)) req.user = user;
    } catch {
      // expired or invalid token: treat as a guest
    }
  }
  next();
};
