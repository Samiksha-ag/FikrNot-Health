import { Router } from 'express';
import { submitApplication, getMyApplication } from '../controllers/doctorController.js';
import { searchDoctors, getPublicDoctor } from '../controllers/doctorSearchController.js';
import { getDoctorReviews } from '../controllers/reviewController.js';
import { reviewPageRules } from '../validators/reviewValidators.js';
import { searchRules } from '../validators/searchValidators.js';
import { idParamRule } from '../validators/adminValidators.js';
import { searchLimiter } from '../middleware/rateLimit.js';
import { applicationRules } from '../validators/doctorValidators.js';
import { validate } from '../middleware/validate.js';
import { protect, authorize, requireVerified } from '../middleware/auth.js';
import { doctorApplicationUpload } from '../middleware/upload.js';

const router = Router();

// Only logged-in doctors with a verified mobile number AND email can apply.
// Order matters: Multer must run before the rules so req.body and req.files exist.
router.post(
  '/application',
  protect,
  authorize('doctor'),
  requireVerified('phone', 'email'),
  doctorApplicationUpload,
  applicationRules,
  validate,
  submitApplication
);

router.get('/application/me', protect, authorize('doctor'), getMyApplication);

// Public (no login): patients can look around before signing up.
// Defined after /application so '/application' is never read as a doctor id.
router.get('/', searchLimiter, searchRules, validate, searchDoctors);
router.get('/:id', idParamRule, validate, getPublicDoctor);
router.get('/:id/reviews', searchLimiter, reviewPageRules, validate, getDoctorReviews);

export default router;
