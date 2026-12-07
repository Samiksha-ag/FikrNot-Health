import { Router } from 'express';
import { signup, login, getMe } from '../controllers/authController.js';
import { signupRules, loginRules } from '../validators/authValidators.js';
import { validate } from '../middleware/validate.js';
import { protect } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';

const router = Router();

// Order: rate limit -> validation rules -> stop if invalid -> controller
router.post('/signup', authLimiter, signupRules, validate, signup);
router.post('/login', authLimiter, loginRules, validate, login);
router.get('/me', protect, getMe);

export default router;
