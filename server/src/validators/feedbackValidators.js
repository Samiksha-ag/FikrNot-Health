import { body, param } from 'express-validator';
import { FEEDBACK_TYPES, FEEDBACK_STATUS, LANGUAGES } from '../constants.js';

// Empty optional fields from the form are skipped
const optional = { values: 'falsy' };

// POST /api/feedback   only the rating is required
export const createFeedbackRules = [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Tap a face to rate FikrNot').toInt(),
  body('type').optional(optional).isIn(FEEDBACK_TYPES).withMessage('Unknown feedback type'),
  body('message').optional(optional).isString().trim().isLength({ max: 1000 }).withMessage('Please keep it under 1000 characters'),
  body('displayName').optional(optional).isString().trim().isLength({ max: 40 }).withMessage('Name can be up to 40 characters'),
  body('allowPublic').optional().isBoolean().withMessage('Invalid choice').toBoolean(),
  body('language').optional().isIn(LANGUAGES).withMessage('Unknown language'),
];

// PATCH /api/admin/feedback/:id   { status } and/or { featured }
export const updateFeedbackRules = [
  param('id').isMongoId().withMessage('Invalid id'),
  body('status').optional().isIn(FEEDBACK_STATUS).withMessage('Status must be new or read'),
  body('featured').optional().isBoolean().withMessage('Invalid choice').toBoolean(),
  body().custom((value) => value.status !== undefined || value.featured !== undefined).withMessage('Nothing to change'),
];
