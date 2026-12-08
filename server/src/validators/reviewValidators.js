import { body, param, query } from 'express-validator';
import { REVIEW_SCORES } from '../constants.js';

export const createReviewRules = [
  body('appointmentId').isMongoId().withMessage('Choose a visit to rate'),
  ...REVIEW_SCORES.map((key) =>
    body(key).isInt({ min: 1, max: 5 }).withMessage('Give 1 to 5 stars for each question').toInt()
  ),
  body('comment').optional({ values: 'falsy' }).isString().trim().isLength({ max: 500 }).withMessage('Comment can be at most 500 characters'),
];

export const replyRules = [
  param('id').isMongoId().withMessage('Invalid id'),
  body('text').isString().trim().isLength({ min: 2, max: 500 }).withMessage('Reply must be 2 to 500 characters'),
];

export const reviewPageRules = [
  param('id').optional().isMongoId().withMessage('Invalid id'),
  query('page').optional().isInt({ min: 1, max: 100 }).withMessage('Invalid page'),
];
