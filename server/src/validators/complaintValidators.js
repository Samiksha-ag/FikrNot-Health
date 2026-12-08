import { body, param } from 'express-validator';
import { COMPLAINT_CATEGORIES } from '../constants.js';

export const createComplaintRules = [
  body('appointmentId').isMongoId().withMessage('Choose the booking this is about'),
  body('category').isIn(COMPLAINT_CATEGORIES).withMessage('Choose what went wrong'),
  body('description')
    .isString()
    .trim()
    .isLength({ min: 20, max: 2000 })
    .withMessage('Please tell us what happened in at least 20 characters'),
];

export const closeComplaintRules = [
  param('id').isMongoId().withMessage('Invalid id'),
  body('action').isIn(['resolve', 'dismiss']).withMessage('Action must be resolve or dismiss'),
  // The patient sees this note, so it must always be written
  body('note').isString().trim().isLength({ min: 5, max: 1000 }).withMessage('Write a note for the patient (5 to 1000 characters)'),
];
