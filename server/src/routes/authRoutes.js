import { Router } from 'express';
import { signup, login, getMe, demoLogin, demoStatus } from '../controllers/authController.js';
import { sendOtp, verifyOtp } from '../controllers/otpController.js';
import { signupRules, loginRules, demoLoginRules } from '../validators/authValidators.js';
import { forgotPassword, resetPassword } from '../controllers/passwordController.js';
import { sendOtpRules, verifyOtpRules } from '../validators/otpValidators.js';
import { forgotPasswordRules, resetPasswordRules } from '../validators/passwordValidators.js';
import { validate } from '../middleware/validate.js';
import { protect } from '../middleware/auth.js';
import { authLimiter, otpLimiter, demoLoginLimiter, passwordResetLimiter } from '../middleware/rateLimit.js';

const router = Router();

// Order: rate limit -> validation rules -> stop if invalid -> controller
router.post('/signup', authLimiter, signupRules, validate, signup);
router.post('/login', authLimiter, loginRules, validate, login);
// One-click demo accounts for evaluators (only when DEMO_LOGIN=on)
router.get('/demo-status', demoStatus);
router.post('/demo-login', demoLoginLimiter, demoLoginRules, validate, demoLogin);
router.get('/me', protect, getMe);

// Forgot password: a 6-digit code goes to the account's verified email
router.post('/password/forgot', passwordResetLimiter, forgotPasswordRules, validate, forgotPassword);
router.post('/password/reset', passwordResetLimiter, resetPasswordRules, validate, resetPassword);

// Verify mobile number / email with a one-time code (must be logged in)
router.post('/otp/send', protect, otpLimiter, sendOtpRules, validate, sendOtp);
router.post('/otp/verify', protect, otpLimiter, verifyOtpRules, validate, verifyOtp);

export default router;
