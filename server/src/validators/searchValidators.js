import { query } from 'express-validator';
import { SPECIALTIES, DOCTOR_LANGUAGES, GENDERS, SEARCH_RADIUS_KM } from '../constants.js';

// Empty strings from the filter dropdowns mean "any", so they are skipped
const optional = { values: 'falsy' };

export const searchRules = [
  query('lat').isFloat({ min: -90, max: 90 }).withMessage('Location is needed to find doctors near you').toFloat(),
  query('lng').isFloat({ min: -180, max: 180 }).withMessage('Location is needed to find doctors near you').toFloat(),
  query('radiusKm')
    .optional(optional)
    .isIn(SEARCH_RADIUS_KM.map(String))
    .withMessage(`Distance must be one of ${SEARCH_RADIUS_KM.join(', ')} km`)
    .toInt(),
  query('specialty').optional(optional).isIn(SPECIALTIES).withMessage('Unknown specialty'),
  query('maxFee').optional(optional).isInt({ min: 0, max: 5000 }).withMessage('Invalid fee').toInt(),
  query('language').optional(optional).isIn(DOCTOR_LANGUAGES).withMessage('Unknown language'),
  query('gender').optional(optional).isIn(GENDERS).withMessage('Unknown gender'),
  query('sort').optional(optional).isIn(['distance', 'fee']).withMessage('Sort by distance or fee'),
];

// GET /api/labs/search
export const labSearchRules = [
  query('testId').isMongoId().withMessage('Choose a test'),
  query('lat').isFloat({ min: -90, max: 90 }).withMessage('Location is needed to find labs near you').toFloat(),
  query('lng').isFloat({ min: -180, max: 180 }).withMessage('Location is needed to find labs near you').toFloat(),
  query('radiusKm')
    .optional(optional)
    .isIn(SEARCH_RADIUS_KM.map(String))
    .withMessage(`Distance must be one of ${SEARCH_RADIUS_KM.join(', ')} km`)
    .toInt(),
  query('sort').optional(optional).isIn(['price', 'distance']).withMessage('Sort by price or distance'),
  query('homeCollection').optional(optional).isBoolean().withMessage('Invalid home collection value').toBoolean(),
];
