import { body } from 'express-validator';

const identifier = body('identifier')
  .isString()
  .trim()
  .notEmpty()
  .isLength({ max: 120 })
  .withMessage('Enter your mobile number or email');

// POST /api/auth/password/forgot
export const forgotPasswordRules = [identifier];

// POST /api/auth/password/reset
export const resetPasswordRules = [
  identifier,
  body('code').isString().trim().matches(/^\d{6}$/).withMessage('Enter the 6-digit code'),
  body('newPassword')
    .isString()
    // Same rule as signup: bcrypt only uses the first 72 bytes
    .isLength({ min: 8, max: 72 })
    .withMessage('Password must be 8 to 72 characters'),
];
