import { body } from 'express-validator';
import { SPECIALTIES, DOCTOR_LANGUAGES, GENDERS, STATE_COUNCILS, WEEK_DAYS } from '../constants.js';

// Forms with files arrive as multipart/form-data, so every field is a string.
// Lists (languages, timings) are sent as JSON strings and parsed here.
export const parseJsonList = (value) => {
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

// Opening days and times, sent as a JSON list: [{ day: 'Mon', open: '10:00', close: '13:00' }]
export const timingsRule = (message) =>
  body('timings')
    .customSanitizer(parseJsonList)
    .custom(
      (list) =>
        list.length > 0 &&
        list.length <= 21 &&
        list.every((t) => WEEK_DAYS.includes(t?.day) && TIME.test(t?.open) && TIME.test(t?.close) && t.open < t.close)
    )
    .withMessage(message);

export const applicationRules = [
  // Professional details
  body('registrationNumber')
    .trim()
    .isLength({ min: 3, max: 30 })
    .withMessage('Enter your medical registration number')
    .bail()
    .matches(/^[A-Za-z0-9/-]+$/)
    .withMessage('Registration number can only have letters, numbers, / and -'),
  body('stateCouncil').isIn(STATE_COUNCILS).withMessage('Choose your medical council'),
  body('qualification')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Enter your qualification, e.g. MBBS'),
  body('specialty').isIn(SPECIALTIES).withMessage('Choose your specialty'),
  body('fee').isInt({ min: 0, max: 5000 }).withMessage('Fee must be between ₹0 and ₹5000').toInt(),
  body('gender').isIn(GENDERS).withMessage('Choose your gender'),
  body('languages')
    .customSanitizer(parseJsonList)
    .custom((list) => list.length > 0 && list.every((l) => DOCTOR_LANGUAGES.includes(l)))
    .withMessage('Pick at least one language you speak with patients'),

  // Identity
  body('aadhaarLast4')
    .trim()
    .matches(/^\d{4}$/)
    .withMessage('Enter only the last 4 digits of your Aadhaar'),

  // Clinic
  body('clinicName').trim().isLength({ min: 2, max: 120 }).withMessage('Enter your clinic name'),
  body('clinicAddress')
    .trim()
    .isLength({ min: 10, max: 300 })
    .withMessage('Enter the full clinic address (at least 10 characters)'),
  body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Pin your clinic on the map').toFloat(),
  body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Pin your clinic on the map').toFloat(),
  timingsRule('Add your clinic days and timings (closing time must be after opening time)'),

  // Where the phone was when the clinic photos were taken (optional: user may deny location)
  body('photoLatitude').optional({ values: 'falsy' }).isFloat({ min: -90, max: 90 }).toFloat(),
  body('photoLongitude').optional({ values: 'falsy' }).isFloat({ min: -180, max: 180 }).toFloat(),

  // Files (Multer has already put them in req.files)
  body('maskedAadhaar').custom((_, { req }) => {
    if (!req.files?.maskedAadhaar?.length) throw new Error('Upload your masked Aadhaar');
    return true;
  }),
  body('selfie').custom((_, { req }) => {
    if (!req.files?.selfie?.length) throw new Error('Take a selfie');
    return true;
  }),
  body('clinicPhotos').custom((_, { req }) => {
    if (!req.files?.clinicPhotos?.length) throw new Error('Add at least one clinic photo');
    return true;
  }),
  body('addressProof').custom((_, { req }) => {
    if (!req.files?.addressProof?.length) throw new Error('Upload a clinic address proof');
    return true;
  }),
];
