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

  req.user = user;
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
