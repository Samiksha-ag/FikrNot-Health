import { body, param, query } from 'express-validator';
import { timingsRule } from './doctorValidators.js';

const fileRequired = (field, message) =>
  body(field).custom((_, { req }) => {
    if (!req.files?.[field]?.length) throw new Error(message);
    return true;
  });

// POST /api/labs/application (multipart form, so every field arrives as text)
export const labApplicationRules = [
  body('name').trim().isLength({ min: 2, max: 120 }).withMessage('Enter the lab name'),
  body('address').trim().isLength({ min: 10, max: 300 }).withMessage('Enter the full lab address (at least 10 characters)'),
  body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Pin your lab on the map').toFloat(),
  body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Pin your lab on the map').toFloat(),
  timingsRule('Add your opening days and times (closing time must be after opening time)'),

  body('registrationNumber')
    .trim()
    .isLength({ min: 3, max: 50 })
    .withMessage('Enter the lab registration number')
    .bail()
    .matches(/^[A-Za-z0-9/ .-]+$/)
    .withMessage('Registration number can only have letters, numbers, spaces, / . and -'),
  body('registeredWith').trim().isLength({ min: 3, max: 150 }).withMessage('Enter the authority the lab is registered with'),
  body('nablAccredited').optional({ values: 'falsy' }).isBoolean().withMessage('Invalid NABL value').toBoolean(),
  body('nablCertificateNumber')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 30 })
    .matches(/^[A-Za-z0-9/-]+$/)
    .withMessage('Invalid NABL certificate number'),

  body('photoLatitude').optional({ values: 'falsy' }).isFloat({ min: -90, max: 90 }).toFloat(),
  body('photoLongitude').optional({ values: 'falsy' }).isFloat({ min: -180, max: 180 }).toFloat(),

  fileRequired('registrationCertificate', 'Upload the lab registration certificate'),
  fileRequired('addressProof', 'Upload a lab address proof'),
  fileRequired('labPhotos', 'Add at least one lab photo'),
];

// PUT /api/labs/prices/:testId
export const priceRules = [
  param('testId').isMongoId().withMessage('Invalid test'),
  body('price').isInt({ min: 0, max: 100000 }).withMessage('Price must be between ₹0 and ₹1,00,000').toInt(),
  body('reportTimeHours').isInt({ min: 1, max: 720 }).withMessage('Report time must be 1 to 720 hours').toInt(),
  body('homeCollection').optional().isBoolean().withMessage('Invalid home collection value').toBoolean(),
];

export const testIdRule = [param('testId').isMongoId().withMessage('Invalid test')];

// GET /api/tests?q=sugar
export const testSearchRules = [query('q').optional({ values: 'falsy' }).isString().trim().isLength({ max: 60 })];
