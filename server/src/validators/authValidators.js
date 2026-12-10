import { body } from 'express-validator';
import { LANGUAGES } from '../constants.js';
import { DEMO_ROLES } from '../services/demo.js';
import { normalizePhone, isValidPhone } from '../utils/phone.js';

// Roles a person can pick at signup. 'admin' is deliberately NOT here:
// admins are created only by a server-side script.
const SIGNUP_ROLES = ['patient', 'doctor', 'lab', 'pharmacy'];

export const signupRules = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be 2 to 80 characters'),

  body('role')
    .optional()
    .isIn(SIGNUP_ROLES)
    .withMessage('Role must be patient, doctor, lab or pharmacy'),

  // Mobile number: required for everyone, cleaned to 10 digits
  body('phone')
    .customSanitizer(normalizePhone)
    .custom(isValidPhone)
    .withMessage('Enter a valid 10-digit mobile number'),

  // Email: required for doctors, labs and medical stores...
  // (Two separate chains, because .optional() switches off a whole chain)
  body('email').custom((value, { req }) => {
    const role = req.body.role || 'patient';
    if (role !== 'patient' && !String(value ?? '').trim()) {
      throw new Error('Email is required for doctors, labs and medical stores');
    }
    return true;
  }),
  // ...and when given (by anyone), it must be a valid email
  body('email')
    .optional({ values: 'falsy' })
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Enter a valid email'),

  body('password')
    .isString()
    // bcrypt only uses the first 72 bytes, so we cap the length
    .isLength({ min: 8, max: 72 })
    .withMessage('Password must be 8 to 72 characters'),

  body('preferredLanguage')
    .optional()
    .isIn(LANGUAGES)
    .withMessage('Language must be en or hi'),
];

// Login with either a mobile number or an email in the same box
export const loginRules = [
  body('identifier')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Enter your mobile number or email'),
  body('password').isString().notEmpty().withMessage('Enter your password'),
];

// POST /api/auth/demo-login
export const demoLoginRules = [body('role').isIn(DEMO_ROLES).withMessage('Choose patient, doctor, lab, medical store or admin')];
