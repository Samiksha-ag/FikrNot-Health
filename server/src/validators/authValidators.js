import { body } from 'express-validator';
import { LANGUAGES } from '../constants.js';

// Roles a person can pick at signup. 'admin' is deliberately NOT here:
// admins are created only by a server-side script.
const SIGNUP_ROLES = ['patient', 'doctor', 'lab'];

const emailRule = body('email')
  .trim()
  .toLowerCase()
  .isEmail()
  .withMessage('Enter a valid email');

export const signupRules = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be 2 to 80 characters'),
  emailRule,
  body('password')
    .isString()
    // bcrypt only uses the first 72 bytes, so we cap the length
    .isLength({ min: 8, max: 72 })
    .withMessage('Password must be 8 to 72 characters'),
  body('role')
    .optional()
    .isIn(SIGNUP_ROLES)
    .withMessage('Role must be patient, doctor or lab'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Enter a valid 10-digit mobile number'),
  body('preferredLanguage')
    .optional()
    .isIn(LANGUAGES)
    .withMessage('Language must be en or hi'),
];

export const loginRules = [
  emailRule,
  body('password').isString().notEmpty().withMessage('Enter your password'),
];
