import { body } from 'express-validator';

const channelRule = body('channel').isIn(['phone', 'email']).withMessage('Channel must be phone or email');

export const sendOtpRules = [channelRule];

export const verifyOtpRules = [
  channelRule,
  body('code')
    .isString()
    .trim()
    .matches(/^\d{6}$/)
    .withMessage('Enter the 6-digit code'),
];
