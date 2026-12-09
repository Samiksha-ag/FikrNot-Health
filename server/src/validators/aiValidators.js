import { body } from 'express-validator';
import { RED_FLAGS, LANGUAGES } from '../constants.js';

// POST /api/ai/assist
export const assistRules = [
  body('text')
    .isString()
    .trim()
    .isLength({ min: 3, max: 500 })
    .withMessage('Please write your problem in 3 to 500 characters'),
  // The same danger-sign checklist as booking: it must be answered before the AI is used
  body('redFlags')
    .isArray({ max: RED_FLAGS.length })
    .withMessage('Please answer the danger-sign questions first')
    .bail()
    .custom((list) => list.every((id) => RED_FLAGS.includes(id)))
    .withMessage('Unknown danger sign'),
  body('language').optional().isIn(LANGUAGES).withMessage('Unknown language'),
  // Location is optional: without it the patient still gets the doctor type and test names
  body('lat').optional({ values: 'null' }).isFloat({ min: -90, max: 90 }).withMessage('Invalid location').toFloat(),
  body('lng').optional({ values: 'null' }).isFloat({ min: -180, max: 180 }).withMessage('Invalid location').toFloat(),
  body('lng')
    .custom((lng, { req }) => (lng == null) === (req.body.lat == null))
    .withMessage('Send both latitude and longitude, or neither'),
];
