import { Router } from 'express';
import { submitPharmacyApplication, getMyPharmacyApplication } from '../controllers/pharmacyController.js';
import { pharmacyApplicationRules } from '../validators/pharmacyValidators.js';
import { validate } from '../middleware/validate.js';
import { protect, authorize, requireVerified } from '../middleware/auth.js';
import { pharmacyApplicationUpload } from '../middleware/upload.js';

const router = Router();

// Only logged-in medical store accounts with a verified mobile number AND email can apply.
// Multer runs before the rules so req.body and req.files exist.
router.post(
  '/application',
  protect,
  authorize('pharmacy'),
  requireVerified('phone', 'email'),
  pharmacyApplicationUpload,
  pharmacyApplicationRules,
  validate,
  submitPharmacyApplication
);
router.get('/application/me', protect, authorize('pharmacy'), getMyPharmacyApplication);

export default router;
