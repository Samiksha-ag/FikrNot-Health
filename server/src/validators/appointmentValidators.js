import { body, param } from 'express-validator';
import { RED_FLAGS } from '../constants.js';

// Date, session, note and the danger-sign answers: the same for doctor visits and lab tests
const bookingBasics = [
  body('date')
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('Choose a date'),
  body('slot')
    .matches(/^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage('Choose a time'),
  body('symptomsNote').optional({ values: 'falsy' }).isString().trim().isLength({ max: 500 }).withMessage('Keep the note under 500 characters'),

  // The danger-sign checklist must have been shown and answered
  body('redFlagChecked').custom((value) => {
    if (value !== true) throw new Error('Please answer the danger-sign questions first');
    return true;
  }),
  body('redFlags')
    .isArray({ max: RED_FLAGS.length })
    .withMessage('Please answer the danger-sign questions first')
    .bail()
    .custom((list) => list.every((id) => RED_FLAGS.includes(id)))
    .withMessage('Unknown danger sign'),
];

export const createRules = [body('doctorId').isMongoId().withMessage('Choose a doctor'), ...bookingBasics];

// POST /api/appointments/lab
export const labBookingRules = [
  body('labId').isMongoId().withMessage('Choose a lab'),
  body('testId').isMongoId().withMessage('Choose a test'),
  body('homeCollection').optional().isBoolean().withMessage('Invalid home collection value').toBoolean(),
  body('collectionAddress')
    .if(body('homeCollection').equals('true'))
    .trim()
    .isLength({ min: 10, max: 300 })
    .withMessage('Enter the full address for home collection (at least 10 characters)'),
  ...bookingBasics,
];

export const updateRules = [
  param('id').isMongoId().withMessage('Invalid id'),
  body('action').isIn(['accept', 'cancel', 'complete', 'refer']).withMessage('Unknown action'),
  body('reason').optional({ values: 'falsy' }).isString().trim().isLength({ max: 300 }).withMessage('Keep it under 300 characters'),
  // A doctor or lab that cancels must tell the patient why
  body('reason').custom((reason, { req }) => {
    if (req.body.action === 'cancel' && ['doctor', 'lab'].includes(req.user?.role) && !String(reason ?? '').trim()) {
      throw new Error('Please tell the patient why you are cancelling');
    }
    return true;
  }),
];
