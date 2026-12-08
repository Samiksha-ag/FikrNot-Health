import { body, param } from 'express-validator';

export const idParamRule = [param('id').isMongoId().withMessage('Invalid id')];

export const statusChangeRules = [
  ...idParamRule,
  body('action')
    .isIn(['approve', 'reject', 'suspend', 'reinstate'])
    .withMessage('Action must be approve, reject, suspend or reinstate'),
  body('reason').optional({ values: 'falsy' }).isString().trim().isLength({ max: 500 }),
  // Negative actions must always say why (the doctor sees this reason)
  body('reason').custom((reason, { req }) => {
    if (['reject', 'suspend'].includes(req.body.action) && !String(reason ?? '').trim()) {
      throw new Error('Please give a reason');
    }
    return true;
  }),
];
