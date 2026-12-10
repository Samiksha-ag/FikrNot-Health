import { body, param, query } from 'express-validator';
import { timingsRule, parseJsonList } from './doctorValidators.js';
import { DELIVERY_RADIUS_KM, DECLINE_REASONS, RED_FLAGS, DELIVERY_ETA_MINUTES } from '../constants.js';
import { normalizePhone, isValidPhone } from '../utils/phone.js';

const fileRequired = (field, message) =>
  body(field).custom((_, { req }) => {
    if (!req.files?.[field]?.length) throw new Error(message);
    return true;
  });

// Licence and registration numbers: letters, numbers, spaces, / . - and brackets, e.g. "DL-20B/1234 (Form 20)"
const LICENCE = /^[A-Za-z0-9/ .()-]+$/;

// POST /api/pharmacies/application (multipart form, so every field arrives as text)
export const pharmacyApplicationRules = [
  body('name').trim().isLength({ min: 2, max: 120 }).withMessage('Enter the store name'),
  body('address').trim().isLength({ min: 10, max: 300 }).withMessage('Enter the full store address (at least 10 characters)'),
  body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Pin your store on the map').toFloat(),
  body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Pin your store on the map').toFloat(),
  timingsRule('Add your opening days and times (closing time must be after opening time)'),
  body('deliveryRadiusKm')
    .isInt()
    .toInt()
    .isIn(DELIVERY_RADIUS_KM)
    .withMessage('Choose how far you deliver'),

  body('drugLicenceNumber')
    .trim()
    .isLength({ min: 3, max: 60 })
    .withMessage('Enter the drug licence number')
    .bail()
    .matches(LICENCE)
    .withMessage('Licence number can only have letters, numbers, spaces and / . ( ) -'),
  body('pharmacistName').trim().isLength({ min: 2, max: 80 }).withMessage("Enter the registered pharmacist's name"),
  body('pharmacistRegistrationNumber')
    .trim()
    .isLength({ min: 2, max: 40 })
    .withMessage("Enter the pharmacist's registration number")
    .bail()
    .matches(LICENCE)
    .withMessage('Registration number can only have letters, numbers, spaces and / . ( ) -'),
  body('pharmacyCouncil').trim().isLength({ min: 3, max: 120 }).withMessage('Enter the State Pharmacy Council'),

  body('photoLatitude').optional({ values: 'falsy' }).isFloat({ min: -90, max: 90 }).toFloat(),
  body('photoLongitude').optional({ values: 'falsy' }).isFloat({ min: -180, max: 180 }).toFloat(),

  fileRequired('drugLicence', 'Upload the drug licence'),
  fileRequired('pharmacistCertificate', "Upload the pharmacist's registration certificate"),
  fileRequired('addressProof', 'Upload a store address proof'),
  fileRequired('storePhotos', 'Add at least one store photo'),
];

export const orderIdRule = [param('id').isMongoId().withMessage('Invalid order')];

// POST /api/medicine-orders (multipart: prescription photo + fields)
export const createOrderRules = [
  body('deliveryAddress')
    .trim()
    .isLength({ min: 10, max: 300 })
    .withMessage('Enter the full delivery address (at least 10 characters)'),
  body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Choose your delivery location').toFloat(),
  body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Choose your delivery location').toFloat(),
  body('note').optional({ values: 'falsy' }).isString().trim().isLength({ max: 300 }).withMessage('Keep the note under 300 characters'),

  // The danger-sign checklist must have been shown and answered (a form field, so it is text)
  body('redFlagChecked').custom((value) => {
    if (value !== 'true' && value !== true) throw new Error('Please answer the danger-sign questions first');
    return true;
  }),
  body('redFlags')
    .customSanitizer(parseJsonList)
    .isArray({ max: RED_FLAGS.length })
    .custom((list) => list.every((id) => RED_FLAGS.includes(id)))
    .withMessage('Unknown danger sign'),

  // Demo patients use the sample prescription (any photo they send is ignored)
  body('prescription').custom((_, { req }) => {
    if (!req.file && !req.user?.isDemo) throw new Error('Add a photo of your prescription');
    return true;
  }),
];

// GET /api/medicine-orders/stores-nearby?lat=..&lng=..
export const nearbyRules = [
  query('lat').isFloat({ min: -90, max: 90 }).withMessage('Location is needed to find stores near you').toFloat(),
  query('lng').isFloat({ min: -180, max: 180 }).withMessage('Location is needed to find stores near you').toFloat(),
];

// POST /api/medicine-orders/:id/choose   body: { pharmacyId }
export const chooseRules = [...orderIdRule, body('pharmacyId').isMongoId().withMessage('Choose a store')];

// POST /api/medicine-orders/:id/cancel   body: { reason? }
export const patientCancelRules = [
  ...orderIdRule,
  body('reason').optional({ values: 'falsy' }).isString().trim().isLength({ max: 300 }),
];

// POST /api/medicine-orders/store/:id/quote
export const quoteRules = [
  ...orderIdRule,
  body('medicinesTotal').isInt({ min: 0, max: 100000 }).withMessage('Medicines total must be ₹0 to ₹1,00,000').toInt(),
  body('deliveryCharge').isInt({ min: 0, max: 500 }).withMessage('Delivery charge must be ₹0 to ₹500').toInt(),
  body('deliveryMinutes').isInt({ min: 10, max: 1440 }).withMessage('Delivery time must be 10 minutes to 24 hours').toInt(),
  body('allAvailable').isBoolean().withMessage('Say whether every medicine is available').toBoolean(),
  body('note')
    .optional({ values: 'falsy' })
    .isString()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Keep the note under 300 characters'),
  body('note').custom((note, { req }) => {
    // When something is missing, the patient must be told what
    if (String(req.body.allAvailable) === 'false' && !String(note ?? '').trim()) {
      throw new Error('Write which medicines are not available');
    }
    return true;
  }),
  // Legal checks the store confirms with each quote
  body('pharmacistChecked').custom((value) => {
    if (value !== true) throw new Error('Your registered pharmacist must check the prescription first');
    return true;
  }),
  body('noRestrictedMedicine').custom((value) => {
    if (value !== true) throw new Error('Orders with Schedule X or narcotic (NDPS) medicines must be declined');
    return true;
  }),
];

// POST /api/medicine-orders/store/:id/decline
export const declineRules = [
  ...orderIdRule,
  body('reason').isIn(DECLINE_REASONS).withMessage('Choose a reason'),
];

// PATCH /api/medicine-orders/store/:id/status   body: { action, reason? }
export const storeStatusRules = [
  ...orderIdRule,
  body('action').isIn(['packed', 'out_for_delivery', 'delivered', 'cancel']).withMessage('Unknown action'),
  body('reason').optional({ values: 'falsy' }).isString().trim().isLength({ max: 300 }),
  body('reason').custom((reason, { req }) => {
    if (req.body.action === 'cancel' && !String(reason ?? '').trim()) throw new Error('Please tell the patient why');
    return true;
  }),
  // Out for delivery: who is bringing the order, their mobile number, and roughly when
  body('deliveryPersonName')
    .if(body('action').equals('out_for_delivery'))
    .isString()
    .withMessage('Enter the delivery person’s name')
    .bail()
    .trim()
    .isLength({ min: 2, max: 60 })
    .withMessage('Enter the delivery person’s name'),
  body('deliveryPersonPhone')
    .if(body('action').equals('out_for_delivery'))
    .customSanitizer((value) => normalizePhone(value ?? ''))
    .custom(isValidPhone)
    .withMessage('Enter a valid 10-digit mobile number for the delivery person'),
  body('etaMinutes')
    .if(body('action').equals('out_for_delivery'))
    .isIn(DELIVERY_ETA_MINUTES.map(String))
    .withMessage('Choose when the order will reach')
    .toInt(),
];
